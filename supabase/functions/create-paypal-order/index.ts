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
    const { product_id, buyer_id, amount, currency } = await req.json();

    if (!product_id || !buyer_id || !amount) {
      return new Response(JSON.stringify({ error: "Missing fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { data: product } = await supabase.from("products").select("*, seller:profiles(*)").eq("id", product_id).single();

    if (!product) {
      return new Response(JSON.stringify({ error: "Product not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = await getPayPalToken();

    const orderRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": `order_${buyer_id.slice(0, 8)}_${Date.now()}`,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          reference_id: product_id,
          description: product.title,
          amount: {
            currency_code: currency ?? "USD",
            value: amount.toFixed(2),
          },
          custom_id: `${buyer_id}|${product.seller_id}`,
        }],
        application_context: {
          brand_name: "Sellora",
          landing_page: "BILLING",
          user_action: "PAY_NOW",
          return_url: "sellora://payment-success",
          cancel_url: "sellora://payment-cancel",
        },
      }),
    });

    const orderData = await orderRes.json();

    if (!orderData.id) {
      return new Response(JSON.stringify({ error: orderData.message ?? "PayPal error" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const approvalUrl = orderData.links?.find((l: any) => l.rel === "approve")?.href;

    const commission = parseFloat((amount * 0.15).toFixed(2));
    const sellerAmount = parseFloat((amount - commission).toFixed(2));

    const { data: order } = await supabase.from("orders").insert({
      buyer_id,
      seller_id: product.seller_id,
      product_id,
      amount,
      currency: currency ?? "USD",
      commission,
      seller_amount: sellerAmount,
      status: "pending",
      payment_method: "paypal",
      paypal_order_id: orderData.id,
    }).select().single();

    return new Response(JSON.stringify({
      order_id: orderData.id,
      approval_url: approvalUrl,
      internal_order_id: order?.id,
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
