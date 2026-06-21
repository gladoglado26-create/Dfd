#!/usr/bin/env bash
# ============================================================
# Sellora Supabase Deployment Script
# Usage: ./supabase/deploy.sh <project-ref>
# Example: ./supabase/deploy.sh kpsvlqgeqkqmxacnmxhh
#
# Set your Supabase CLI token before running:
#   export SUPABASE_CLI_TOKEN=your_token_here
#
# All other secrets (Groq, Paystack, PayPal) are set directly
# in the Supabase dashboard → Project Settings → Secrets
# Never put API keys in this file.
# ============================================================
set -e

PROJECT_REF="${1:-}"
if [ -z "$PROJECT_REF" ]; then
  echo "Usage: $0 <project-ref>"
  echo "Find your project ref at: https://supabase.com/dashboard"
  exit 1
fi

if [ -z "$SUPABASE_CLI_TOKEN" ]; then
  echo "ERROR: SUPABASE_CLI_TOKEN is not set."
  echo "Get your token at: https://supabase.com/dashboard/account/tokens"
  echo "Then run: export SUPABASE_CLI_TOKEN=your_token_here"
  exit 1
fi

echo "=== Installing Supabase CLI ==="
npm install -g supabase --no-fund --quiet 2>/dev/null || true

echo "=== Linking project: $PROJECT_REF ==="
SUPABASE_ACCESS_TOKEN="$SUPABASE_CLI_TOKEN" supabase link --project-ref "$PROJECT_REF"

echo ""
echo "=== NOTE: Set these secrets in the Supabase dashboard ==="
echo "    https://supabase.com/dashboard/project/$PROJECT_REF/settings/functions"
echo "    Required secrets: GROQ_API_KEY, PAYSTACK_SECRET_KEY,"
echo "                      PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET"
echo ""

echo "=== Deploying edge functions ==="
FUNCTIONS=(
  monitor-message
  send-push
  init-boost-payment
  verify-paystack
  create-paypal-order
  capture-paypal-order
  moderate-product
  calculate-trust-score
  risk-score
)

for fn in "${FUNCTIONS[@]}"; do
  echo "  Deploying $fn..."
  SUPABASE_ACCESS_TOKEN="$SUPABASE_CLI_TOKEN" supabase functions deploy "$fn" \
    --project-ref "$PROJECT_REF" --no-verify-jwt 2>&1 | tail -2
done

echo ""
echo "=== SQL Migration ==="
echo "Run this file in the Supabase SQL Editor:"
echo "  supabase/migrations/20260621_sellora_schema.sql"
echo "  https://supabase.com/dashboard/project/$PROJECT_REF/sql"
echo ""
echo "=== Done! ==="
echo "Functions live at: https://$PROJECT_REF.supabase.co/functions/v1/"
