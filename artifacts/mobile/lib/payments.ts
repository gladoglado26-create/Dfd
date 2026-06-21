import * as WebBrowser from "expo-web-browser";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

async function callEdge<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${fn}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data as T;
}

export type BoostPaymentResult =
  | { success: true; expires_at: string }
  | { success: false; error: string; pending?: boolean };

export async function initiateBoostPayment(opts: {
  productId: string;
  tier: string;
  email: string;
  userId: string;
}): Promise<BoostPaymentResult> {
  try {
    const init = await callEdge<{ authorization_url: string; reference: string }>("init-boost-payment", {
      product_id: opts.productId,
      tier: opts.tier,
      email: opts.email,
      user_id: opts.userId,
    });

    const result = await WebBrowser.openAuthSessionAsync(
      init.authorization_url,
      "sellora://boost-callback"
    );

    if (result.type === "dismiss" || result.type === "cancel") {
      return { success: false, error: "Payment cancelled", pending: false };
    }

    let attempts = 0;
    while (attempts < 12) {
      await new Promise((r) => setTimeout(r, 2500));
      try {
        const verify = await callEdge<{ paid: boolean; expires_at?: string }>("verify-paystack", {
          reference: init.reference,
        });
        if (verify.paid) {
          return { success: true, expires_at: verify.expires_at ?? "" };
        }
      } catch {
        // continue polling
      }
      attempts++;
    }

    return { success: false, error: "Payment not confirmed yet. Check back in a moment.", pending: true };
  } catch (err: any) {
    return { success: false, error: err.message ?? "Payment failed" };
  }
}

export type OrderPaymentResult =
  | { success: true; order_id: string }
  | { success: false; error: string };

export async function initiatePayPalOrder(opts: {
  productId: string;
  buyerId: string;
  amount: number;
  currency: string;
}): Promise<OrderPaymentResult> {
  try {
    const order = await callEdge<{ order_id: string; approval_url: string; internal_order_id: string }>("create-paypal-order", {
      product_id: opts.productId,
      buyer_id: opts.buyerId,
      amount: opts.amount,
      currency: opts.currency,
    });

    const result = await WebBrowser.openAuthSessionAsync(
      order.approval_url,
      "sellora://payment-success"
    );

    if (result.type === "dismiss" || result.type === "cancel") {
      return { success: false, error: "Payment cancelled" };
    }

    const capture = await callEdge<{ captured: boolean; order_id: string }>("capture-paypal-order", {
      paypal_order_id: order.order_id,
    });

    if (capture.captured) {
      return { success: true, order_id: capture.order_id };
    }

    return { success: false, error: "Payment capture failed. Please contact support." };
  } catch (err: any) {
    return { success: false, error: err.message ?? "Payment failed" };
  }
}
