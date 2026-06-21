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

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json();
    const { user_id, event_type, details, ip_address } = body;

    if (!user_id || !event_type) {
      return new Response(JSON.stringify({ error: "user_id and event_type required" }), { status: 400, headers: corsHeaders });
    }

    const severity = getSeverity(event_type);

    await supabase.from("risk_events").insert({
      user_id, event_type, severity, details, ip_address,
    }).catch(() => {});

    const { data: profile } = await supabase.from("profiles").select("risk_score, is_suspended, warning_count").eq("id", user_id).single();
    const currentRisk = Number(profile?.risk_score ?? 0);
    const increment = getIncrement(event_type);
    const newRisk = Math.min(100, currentRisk + increment);

    const result: { action: string; risk_score: number; message?: string } = { action: "none", risk_score: newRisk };

    if (newRisk >= 80 && !profile?.is_suspended) {
      const reason = getAutoSuspensionReason(event_type);
      await supabase.from("profiles").update({
        is_suspended: true,
        suspension_reason: reason,
        suspension_expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        risk_score: newRisk,
      }).eq("id", user_id);
      result.action = "suspended";
      result.message = reason;
    } else if (newRisk >= 50) {
      await supabase.from("profiles").update({ risk_score: newRisk }).eq("id", user_id);
      if (severity === "high") {
        result.action = "warning";
        result.message = getWarningMessage(event_type);
      }
    } else {
      await supabase.from("profiles").update({ risk_score: newRisk }).eq("id", user_id);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});

type EventType = string;

function getSeverity(event: EventType): string {
  const high = ["payment_solicitation", "off_platform_payment", "duplicate_account", "fake_identity", "scam_link"];
  const medium = ["spam_message", "bulk_message", "phone_number_shared", "emulator_detected", "vpn_detected"];
  if (high.includes(event)) return "high";
  if (medium.includes(event)) return "medium";
  return "low";
}

function getIncrement(event: EventType): number {
  const increments: Record<string, number> = {
    payment_solicitation: 25,
    off_platform_payment: 20,
    duplicate_account: 30,
    fake_identity: 35,
    scam_link: 25,
    spam_message: 10,
    bulk_message: 15,
    phone_number_shared: 8,
    emulator_detected: 20,
    vpn_detected: 5,
    repeated_report: 12,
    fake_listing: 18,
    login_anomaly: 8,
  };
  return increments[event] ?? 5;
}

function getAutoSuspensionReason(event: EventType): string {
  const reasons: Record<string, string> = {
    payment_solicitation: "Repeated off-platform payment requests detected.",
    spam_message: "Excessive spam messaging behaviour detected.",
    duplicate_account: "Multiple accounts detected on the same device.",
    fake_identity: "Fraudulent identity verification attempt detected.",
    scam_link: "Sharing of scam or phishing links detected.",
  };
  return reasons[event] ?? "Automated suspension due to policy violations. Please appeal if you believe this is an error.";
}

function getWarningMessage(event: EventType): string {
  const messages: Record<string, string> = {
    payment_solicitation: "Requesting payments outside the platform violates our terms.",
    phone_number_shared: "Sharing contact details in chat is not allowed.",
    spam_message: "Sending repeated identical messages is considered spam.",
    scam_link: "Sharing external links is not permitted.",
  };
  return messages[event] ?? "Your recent activity has been flagged for review.";
}
