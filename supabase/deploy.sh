#!/usr/bin/env bash
# ============================================================
# Sellora Supabase Deployment Script
# Usage: ./supabase/deploy.sh <project-ref>
# Example: ./supabase/deploy.sh abcdefghijklmnop
# ============================================================
set -e

PROJECT_REF="${1:-}"
if [ -z "$PROJECT_REF" ]; then
  echo "Usage: $0 <project-ref>"
  echo "Find your project ref in: https://supabase.com/dashboard → Project Settings → General"
  exit 1
fi

CLI_TOKEN="sbp_7d07dff91b1c00cf558f31ef4cc706b87673dfb7"

echo "=== Installing Supabase CLI ==="
npm install -g supabase --no-fund --quiet 2>/dev/null || true

echo "=== Linking Supabase project ==="
SUPABASE_ACCESS_TOKEN="$CLI_TOKEN" supabase link --project-ref "$PROJECT_REF"

echo "=== Setting secrets ==="
SUPABASE_ACCESS_TOKEN="$CLI_TOKEN" supabase secrets set \
  GROQ_API_KEY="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" \
  PAYSTACK_SECRET_KEY="sk_live_e6902133064641118edd10fa71df808ad2b2619a" \
  PAYPAL_CLIENT_ID="Adinz0qA7edjXrpqq9p4O5HvPY9pqmjMxY6d10iq5od9CeOXTFJkubLY-8Sv1a-AcZP9RI_j4v8FZSBP" \
  PAYPAL_CLIENT_SECRET="EBDLCiUuT_RCx6lSoQ-lubvNd2ZNgnCrFqqnSMC8P0YjJcPKxlBNfBtZpFuaXeRCc_g-RURimgCIOrEU" \
  --project-ref "$PROJECT_REF"

echo "=== Deploying edge functions ==="
FUNCTIONS=(monitor-message send-push init-boost-payment verify-paystack create-paypal-order capture-paypal-order moderate-product)

for fn in "${FUNCTIONS[@]}"; do
  echo "Deploying $fn..."
  SUPABASE_ACCESS_TOKEN="$CLI_TOKEN" supabase functions deploy "$fn" --project-ref "$PROJECT_REF" --no-verify-jwt
done

echo ""
echo "=== Running SQL migration ==="
echo "Please run this in your Supabase SQL editor:"
echo "  https://supabase.com/dashboard/project/$PROJECT_REF/sql"
echo ""
echo "Or use: SUPABASE_ACCESS_TOKEN=$CLI_TOKEN supabase db push --project-ref $PROJECT_REF"
echo ""
echo "=== Done! ==="
echo "Edge functions deployed to: https://$PROJECT_REF.supabase.co/functions/v1/"
echo ""
echo "=== Next steps ==="
echo "1. Add your Paystack webhook URL in dashboard: https://dashboard.paystack.com/#/settings/developer"
echo "   Webhook URL: https://$PROJECT_REF.supabase.co/functions/v1/verify-paystack"
echo "2. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in Replit secrets"
echo "3. Set EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_live_eac6ab6a2694dc6cab6ff5bfdfeb3d46c1ada852 in Replit secrets"
