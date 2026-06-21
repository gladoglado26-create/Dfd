# Sellora Marketplace

A feature-rich mobile marketplace app built with Expo/React Native, backed by Supabase. Supports buying and selling, real-time chat, AI moderation, Paystack boost payments, PayPal product orders, push notifications, and more.

## Run & Operate

- `pnpm --filter @workspace/mobile run dev` — run the Expo app (preview in Replit mobile tab)
- `pnpm --filter @workspace/mobile run typecheck` — typecheck the mobile app
- `./supabase/deploy.sh <project-ref>` — deploy all Supabase edge functions and set secrets
- Required env vars: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY`

## Stack

- Expo SDK (React Native), Expo Router (file-system routing)
- Supabase (Postgres + Auth + Storage + Edge Functions)
- Deno edge functions (Groq AI, Paystack, PayPal)
- expo-image, expo-image-manipulator, FlashList, react-native-reanimated

## Where things live

- `artifacts/mobile/app/` — all screens (Expo Router)
- `artifacts/mobile/contexts/AuthContext.tsx` — auth + profile + push token registration
- `artifacts/mobile/lib/supabase.ts` — Supabase client, types, constants
- `artifacts/mobile/lib/notifications.ts` — push tokens, message monitoring, product moderation
- `artifacts/mobile/lib/payments.ts` — Paystack boost flow, PayPal order flow
- `artifacts/mobile/lib/imageUtils.ts` — image compression with expo-image-manipulator
- `supabase/functions/` — all edge functions (Deno)
- `supabase/migrations/` — SQL migrations for all tables
- `supabase/deploy.sh` — deploy script (needs project ref)

## Architecture decisions

- All secret API keys (Paystack secret, PayPal, Groq) live in Supabase secrets only — never in client env vars
- PayPal orders deduct 15% commission before crediting seller wallet
- Groq AI monitors chat messages for policy violations (phone numbers, money requests, links, spam, scams)
- Groq AI moderates product listings after posting; critical violations trigger 120-day seller suspension
- Push notifications use Expo Push API via the send-push edge function
- Paystack payment flow: mobile → edge function init → WebBrowser open authorization_url → poll verify edge function

## Product

- **Home feed**: Browse listings, near-me GPS filtering, category search
- **Chat**: Real-time messaging, AI-powered violation detection, block/report
- **Sell**: Post listings with image compression, AI content moderation
- **Boost**: Paystack-powered sponsored listings (5 tiers, Basic → Elite)
- **Buy Now**: PayPal checkout with 15% platform commission, seller wallet credit
- **Dashboard**: Edit/archive/delete/relist/mark-sold + wallet balance
- **Notifications**: Push (Expo) + in-app notification centre
- **Verification / KYC**: Document upload + OCR + appeal flow
- **Suspension**: Automatic 120-day suspension for critical policy violations

## User preferences

_None recorded yet._

## Gotchas

- `router.replace("/(tabs)/")` causes TS2345 — use `"/(tabs)" as any` instead
- expo-notifications permissions: cast result to `any` and check `.granted ?? .status === "granted"`
- Edge functions require Supabase project ref to deploy — run `./supabase/deploy.sh <ref>`
- The SQL migration must be run in Supabase SQL Editor before the app works with new tables
- Paystack amounts are in kobo (×100 of NGN)

## Pointers

- See the `pnpm-workspace` skill for workspace structure
- Supabase edge functions use Deno runtime — import from `https://esm.sh/` not npm
