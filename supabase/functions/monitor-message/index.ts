import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are a content moderator for Sellora, a marketplace app. Analyze messages for:
1. Requests for money transfers outside the platform (send money, pay me on M-Pesa, bank transfer, etc.)
2. Phone numbers (any format: +254..., 07..., 0800..., etc.)
3. External links (http://, https://, www., bit.ly, etc.)
4. Spam patterns (copy-paste offers, lottery/prize claims)
5. Scam patterns (advance fee fraud, overpayment scams, "I am interested buyer from abroad")

Return JSON: { "flagged": boolean, "type": "money_request"|"phone_number"|"external_link"|"spam"|"scam"|"safe", "severity": "low"|"medium"|"high", "reason": "brief explanation" }`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { message_id, chat_id, user_id, content } = await req.json();

    if (!content || !message_id || !chat_id || !user_id) {
      return new Response(JSON.stringify({ error: "Missing fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Analyze this marketplace message: "${content}"` },
        ],
        temperature: 0.1,
        max_tokens: 200,
        response_format: { type: "json_object" },
      }),
    });

    let result = { flagged: false, type: "safe", severity: "low", reason: "" };

    if (groqRes.ok) {
      const groqData = await groqRes.json();
      const text = groqData.choices?.[0]?.message?.content ?? "{}";
      try {
        result = JSON.parse(text);
      } catch {
        // parse fail — treat as safe
      }
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    if (result.flagged && result.type !== "safe") {
      await supabase.from("warnings").insert({
        user_id,
        chat_id,
        message_id,
        reason: result.reason,
        type: result.type,
      });

      if (result.severity === "high") {
        await supabase.from("notifications").insert({
          user_id,
          title: "⚠️ Policy Warning",
          body: `Your message was flagged: ${result.reason}. Continued violations may result in suspension.`,
          type: "warning",
          data: { chat_id, type: result.type },
          is_read: false,
        });
      }
    }

    return new Response(JSON.stringify({ flagged: result.flagged, type: result.type, severity: result.severity }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
