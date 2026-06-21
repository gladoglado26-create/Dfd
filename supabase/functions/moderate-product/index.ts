import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MODERATION_PROMPT = `You are a product listing moderator for Sellora marketplace. Analyze this listing for:
1. Illegal items (weapons, drugs, stolen goods, counterfeit items, protected wildlife)
2. Prohibited content (adult content, hate material, scam services)
3. Policy violations (misleading pricing, duplicate spam listings, fake products)

Be accurate. Legitimate everyday items (phones, clothes, electronics, food, vehicles) are allowed.

Return JSON: {
  "approved": boolean,
  "severity": "clean"|"low"|"medium"|"high"|"critical",
  "flags": string[],
  "reason": string,
  "suspend_seller": boolean
}

suspend_seller should only be true for critical violations (weapons, drugs, explicit illegal activity).`;

const SUSPENSION_DAYS = 120;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { product_id } = await req.json();

    if (!product_id) {
      return new Response(JSON.stringify({ error: "Missing product_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { data: product } = await supabase
      .from("products")
      .select("*")
      .eq("id", product_id)
      .single();

    if (!product) {
      return new Response(JSON.stringify({ error: "Product not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const listingText = `Title: ${product.title}\nCategory: ${product.category}\nDescription: ${product.description}\nPrice: ${product.price} ${product.currency}`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: MODERATION_PROMPT },
          { role: "user", content: listingText },
        ],
        temperature: 0.1,
        max_tokens: 300,
        response_format: { type: "json_object" },
      }),
    });

    let result = { approved: true, severity: "clean", flags: [], reason: "", suspend_seller: false };

    if (groqRes.ok) {
      const groqData = await groqRes.json();
      const text = groqData.choices?.[0]?.message?.content ?? "{}";
      try {
        result = JSON.parse(text);
      } catch {
        // parse fail — treat as clean
      }
    }

    await supabase.from("moderation_logs").insert({
      product_id,
      action: result.approved ? "approved" : "rejected",
      reason: result.reason,
      ai_score: result.severity === "clean" ? 0 : result.severity === "low" ? 0.25 : result.severity === "medium" ? 0.5 : result.severity === "high" ? 0.75 : 1.0,
      ai_flags: result.flags ?? [],
    });

    if (!result.approved) {
      await supabase.from("products").update({ status: "rejected" }).eq("id", product_id);

      await supabase.from("notifications").insert({
        user_id: product.seller_id,
        title: "❌ Listing Removed",
        body: `Your listing "${product.title}" was removed: ${result.reason}. Please review our policies and relist.`,
        type: "moderation",
        data: { product_id, reason: result.reason, flags: result.flags },
        is_read: false,
      });

      if (result.suspend_seller || result.severity === "critical") {
        const suspendUntil = new Date();
        suspendUntil.setDate(suspendUntil.getDate() + SUSPENSION_DAYS);

        await supabase.from("profiles").update({
          is_suspended: true,
          suspension_reason: `Listing policy violation (${SUSPENSION_DAYS}-day suspension): ${result.reason}`,
          suspension_expires_at: suspendUntil.toISOString(),
        }).eq("id", product.seller_id);

        await supabase.from("notifications").insert({
          user_id: product.seller_id,
          title: "🚫 Account Suspended",
          body: `Your account has been suspended for ${SUSPENSION_DAYS} days due to a critical listing violation. You may appeal in the app.`,
          type: "suspension",
          data: { reason: result.reason, expires_at: suspendUntil.toISOString() },
          is_read: false,
        });
      }
    }

    return new Response(JSON.stringify({ approved: result.approved, severity: result.severity, flags: result.flags }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
