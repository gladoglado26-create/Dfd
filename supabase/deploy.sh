#!/usr/bin/env bash
# ============================================================
# Sellora Supabase Deployment Script
# Usage: ./supabase/deploy.sh <project-ref>
# Example: ./supabase/deploy.sh abcdefghijklmnop
#
# Required environment variables (set before running):
#   SUPABASE_CLI_TOKEN     - Supabase personal access token
#   GROQ_API_KEY           - Groq API key
#   PAYSTACK_SECRET_KEY    - Paystack live secret key
#   PAYPAL_CLIENT_ID       - PayPal client ID
#   PAYPAL_CLIENT_SECRET   - PayPal client secret
# ============================================================
set -e

PROJECT_REF="${1:-}"
if [ -z "$PROJECT_REF" ]; then
  echo "Usage: $0 <project-ref>"
  echo "Find your project ref in: https://supabase.com/dashboard → Project Settings → General"
  exit 1
fi

# Validate required env vars
REQUIRED_VARS=(SUPABASE_CLI_TOKEN GROQ_API_KEY PAYSTACK_SECRET_KEY PAYPAL_CLIENT_ID PAYPAL_CLIENT_SECRET)
for var in "${REQUIRED_VARS[@]}"; do
  if [ -z "${!var}" ]; then
    echo "ERROR: Required environment variable '$var' is not set."
    echo "Example: export $var=your_value_here"
    exit 1
  fi
done

echo "=== Installing Supabase CLI ==="
npm install -g supabase --no-fund --quiet 2>/dev/null || true

echo "=== Linking Supabase project ==="
SUPABASE_ACCESS_TOKEN="$SUPABASE_CLI_TOKEN" supabase link --project-ref "$PROJECT_REF"

echo "=== Setting secrets ==="
SUPABASE_ACCESS_TOKEN="$SUPABASE_CLI_TOKEN" supabase secrets set \
  GROQ_API_KEY="$GROQ_API_KEY" \
  PAYSTACK_SECRET_KEY="$PAYSTACK_SECRET_KEY" \
  PAYPAL_CLIENT_ID="$PAYPAL_CLIENT_ID" \
  PAYPAL_CLIENT_SECRET="$PAYPAL_CLIENT_SECRET" \
  --project-ref "$PROJECT_REF"

echo "=== Deploying edge functions ==="
FUNCTIONS=(monitor-message send-push init-boost-payment verify-paystack create-paypal-order capture-paypal-order moderate-product)

for fn in "${FUNCTIONS[@]}"; do
  echo "Deploying $fn..."
  SUPABASE_ACCESS_TOKEN="$SUPABASE_CLI_TOKEN" supabase functions deploy "$fn" --project-ref "$PROJECT_REF" --no-verify-jwt
done

echo ""
echo "=== Running SQL migration ==="
echo "Please run supabase/migrations/20260621_sellora_schema.sql in your Supabase SQL editor:"
echo "  https://supabase.com/dashboard/project/$PROJECT_REF/sql"
echo ""
echo "=== Done! ==="
echo "Edge functions deployed to: https://$PROJECT_REF.supabase.co/functions/v1/"
echo ""
echo "=== Next steps ==="
echo "1. Add your Paystack webhook URL in dashboard: https://dashboard.paystack.com/#/settings/developer"
echo "   Webhook URL: https://$PROJECT_REF.supabase.co/functions/v1/verify-paystack"
echo "2. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in Replit secrets"
echo "3. Set EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY in Replit secrets"
