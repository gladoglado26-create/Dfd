import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

Deno.serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json();
    if (!user_id) return new Response(JSON.stringify({ error: "user_id required" }), { status: 400, headers: corsHeaders });

    const score = await calculateScore(user_id);
    const level = score >= 80 ? 3 : score >= 50 ? 2 : 1;

    await supabase.from("profiles").update({ trust_score: score, verification_level: level }).eq("id", user_id);

    return new Response(JSON.stringify({ trust_score: score, verification_level: level }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});

async function calculateScore(userId: string): Promise<number> {
  let score = 40;

  const [profile, orders, reviews, reports, warnings, appeals] = await Promise.all([
    supabase.from("profiles").select("is_verified, verification_status, created_at, is_suspended").eq("id", userId).single(),
    supabase.from("orders").select("id, status").eq("seller_id", userId),
    supabase.from("reviews").select("rating").eq("seller_id", userId),
    supabase.from("seller_reports").select("id, status").eq("seller_id", userId),
    supabase.from("warnings").select("id").eq("user_id", userId),
    supabase.from("suspension_appeals").select("status").eq("user_id", userId).order("created_at", { ascending: false }).limit(1),
  ]);

  const p = profile.data;
  if (!p) return 0;

  if (p.is_suspended) return Math.max(0, score - 40);

  if (p.verification_status === "approved") score += 20;
  else if (p.verification_status === "pending") score += 5;

  const accountAgeDays = (Date.now() - new Date(p.created_at).getTime()) / (1000 * 60 * 60 * 24);
  score += Math.min(10, Math.floor(accountAgeDays / 30));

  const completedOrders = (orders.data ?? []).filter((o) => o.status === "paid").length;
  score += Math.min(15, completedOrders * 2);

  const reviewList = reviews.data ?? [];
  const positiveReviews = reviewList.filter((r) => r.rating >= 4).length;
  const negativeReviews = reviewList.filter((r) => r.rating <= 2).length;
  score += Math.min(10, positiveReviews);
  score -= Math.min(10, negativeReviews * 2);

  const validReports = (reports.data ?? []).filter((r) => r.status !== "dismissed").length;
  score -= Math.min(25, validReports * 5);

  const warningCount = (warnings.data ?? []).length;
  score -= Math.min(15, warningCount * 3);

  if (appeals.data?.[0]?.status === "rejected") score -= 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}
