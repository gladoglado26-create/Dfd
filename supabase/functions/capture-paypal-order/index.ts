import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAYPAL_CLIENT_ID = Deno.env.get("PAYPAL_CLIENT_ID")!;
const PAYPAL_CLIENT_SECRET = Deno.env.get("PAYPAL_CLIENT_SECRET")!;
const PAYPAL_BASE = "https://api-m.paypal.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function getPayPalToken(): Promise<string> {
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  return data.access_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { paypal_order_id } = await req.json();

    if (!paypal_order_id) {
      return new Response(JSON.stringify({ error: "Missing paypal_order_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = await getPayPalToken();

    const captureRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${paypal_order_id}/capture`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const captureData = await captureRes.json();

    if (captureData.status !== "COMPLETED") {
      return new Response(JSON.stringify({ captured: false, status: captureData.status, error: captureData.message }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { data: order } = await supabase
      .from("orders")
      .select("*")
      .eq("paypal_order_id", paypal_order_id)
      .single();

    if (!order || order.status === "paid") {
      return new Response(JSON.stringify({ captured: true, already_processed: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("orders").update({
      status: "paid",
      payment_id: captureData.id,
      updated_at: new Date().toISOString(),
    }).eq("paypal_order_id", paypal_order_id);

    const { data: sellerProfile } = await supabase.from("profiles").select("wallet_balance").eq("id", order.seller_id).single();
    const currentBalance = sellerProfile?.wallet_balance ?? 0;
    await supabase.from("profiles").update({
      wallet_balance: currentBalance + order.seller_amount,
    }).eq("id", order.seller_id);

    await supabase.from("products").update({ status: "sold" }).eq("id", order.product_id);

    await supabase.from("notifications").insert([
      {
        user_id: order.seller_id,
        title: "💰 Payment Received!",
        body: `You received ${order.seller_amount.toFixed(2)} ${order.currency} in your wallet (15% platform fee deducted).`,
        type: "payment",
        data: { order_id: order.id, product_id: order.product_id },
        is_read: false,
      },
      {
        user_id: order.buyer_id,
        title: "✅ Payment Successful!",
        body: `Your purchase is confirmed. Contact the seller to arrange delivery or pickup.`,
        type: "payment",
        data: { order_id: order.id, product_id: order.product_id },
        is_read: false,
      },
    ]);

    return new Response(JSON.stringify({
      captured: true,
      order_id: order.id,
      seller_credited: order.seller_amount,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
