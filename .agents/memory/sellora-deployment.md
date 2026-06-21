---
name: Sellora deployment and secrets
description: How to deploy Supabase edge functions and set API keys securely for Sellora marketplace.
---

## Rule
Run `./supabase/deploy.sh <project-ref>` to deploy all edge functions and set Supabase secrets.

**Why:** API keys (Paystack, PayPal, Groq) must be Supabase secrets — never client env vars.

## How to apply
- Supabase CLI token is already embedded in deploy.sh (sbp_...)
- Client only gets EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY (safe — public key only)
- Server edge functions read PAYSTACK_SECRET_KEY, PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, GROQ_API_KEY from Deno.env.get()
- Run SQL migration in Supabase SQL editor after deploying functions
- Edge functions: monitor-message, send-push, init-boost-payment, verify-paystack, create-paypal-order, capture-paypal-order, moderate-product
