import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const TIER_DAYS: Record<string, number> = {
  basic: 1,
  starter: 3,
  growth: 7,
  pro: 14,
  elite: 30,
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { reference } = await req.json();

    if (!reference) {
      return new Response(JSON.stringify({ error: "Missing reference" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { "Authorization": `Bearer ${PAYSTACK_SECRET}` },
    });
    const verifyData = await verifyRes.json();

    if (!verifyData.status || verifyData.data?.status !== "success") {
      return new Response(JSON.stringify({ paid: false, status: verifyData.data?.status ?? "unknown" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { data: boostPayment } = await supabase
      .from("boost_payments")
      .select("*")
      .eq("paystack_ref", reference)
      .single();

    if (!boostPayment || boostPayment.status === "paid") {
      return new Response(JSON.stringify({ paid: true, already_processed: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("boost_payments").update({ status: "paid" }).eq("paystack_ref", reference);

    const days = TIER_DAYS[boostPayment.tier] ?? 1;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    await supabase.from("products").update({
      is_boosted: true,
      boost_expires_at: expiresAt.toISOString(),
    }).eq("id", boostPayment.product_id);

    await supabase.from("boosts").insert({
      product_id: boostPayment.product_id,
      user_id: boostPayment.user_id,
      tier: boostPayment.tier,
      price: boostPayment.amount,
      days,
      expires_at: expiresAt.toISOString(),
      status: "active",
    });

    await supabase.from("notifications").insert({
      user_id: boostPayment.user_id,
      title: "🚀 Boost Activated!",
      body: `Your listing boost is now live for ${days} day${days > 1 ? "s" : ""}. Sit back and watch the views roll in!`,
      type: "boost",
      data: { product_id: boostPayment.product_id },
      is_read: false,
    });

    return new Response(JSON.stringify({ paid: true, expires_at: expiresAt.toISOString() }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
