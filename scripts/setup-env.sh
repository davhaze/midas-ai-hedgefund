#!/bin/bash
# ═══════════════════════════════════════════════════════════
# Midas AI Hedge Fund — Environment Setup Script
# ═══════════════════════════════════════════════════════════
# Usage:
#   bash scripts/setup-env.sh            # Interactive setup
#   bash scripts/setup-env.sh --local    # Quick local setup
#   bash scripts/setup-env.sh --deploy   # Interactive deploy setup
# ═══════════════════════════════════════════════════════════

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   MIDAS AI HEDGE FUND - SETUP         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

MODE="${1:-interactive}"

if [ "$MODE" = "--local" ]; then
    echo -e "${YELLOW}Quick local setup — generating .env.local from example...${NC}"
    if [ -f ".env.local" ]; then
        echo -e "${RED}.env.local already exists. Remove it first to regenerate.${NC}"
        exit 1
    fi
    cp .env.local.example .env.local
    echo -e "${GREEN}✅ Created .env.local${NC}"
    echo -e "${YELLOW}⚠  Edit .env.local with your real API keys before running 'npm run dev'${NC}"
    exit 0
fi

if [ "$MODE" = "--deploy" ]; then
    echo -e "${YELLOW}Deploy setup — generating .env.production for deployment...${NC}"
    echo ""
    echo -e "Choose platform:"
    echo "  1) Vercel (recommended for Next.js)"
    echo "  2) Railway (Docker-based)"
    read -p "Platform [1]: " PLATFORM
    PLATFORM="${PLATFORM:-1}"

    TARGET=".env.production"
    if [ -f "$TARGET" ]; then
        echo -e "${RED}$TARGET already exists. Remove it first.${NC}"
        exit 1
    fi

    cp .env.example "$TARGET"
    echo -e "${GREEN}✅ Created $TARGET${NC}"

    # Interactive fill for critical vars
    echo ""
    echo -e "${YELLOW}Enter your API keys (press Enter to skip, edit later):${NC}"

    read -p "Anthropic API Key (sk-ant-...): " ANTHROPIC_KEY
    read -p "Supabase URL: " SUPABASE_URL
    read -p "Supabase Anon Key: " SUPABASE_ANON
    read -p "Supabase Service Role Key: " SUPABASE_SERVICE
    read -p "Risk HMAC Secret (min 32 chars): " HMAC_SECRET
    read -p "TradingView Webhook Secret: " TV_SECRET
    read -p "Stripe Webhook Secret: " STRIPE_WH
    read -p "Stripe Secret Key: " STRIPE_KEY
    read -p "App URL (https://your-domain.com): " APP_URL

    # Fill in the .env.production
    if [ -n "$ANTHROPIC_KEY" ]; then sed -i "s|ANTHROPIC_API_KEY=|ANTHROPIC_API_KEY=$ANTHROPIC_KEY|" "$TARGET"; fi
    if [ -n "$SUPABASE_URL" ]; then sed -i "s|NEXT_PUBLIC_SUPABASE_URL=|NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL|" "$TARGET"; fi
    if [ -n "$SUPABASE_ANON" ]; then sed -i "s|NEXT_PUBLIC_SUPABASE_ANON_KEY=|NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON|" "$TARGET"; fi
    if [ -n "$SUPABASE_SERVICE" ]; then sed -i "s|SUPABASE_SERVICE_ROLE_KEY=|SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE|" "$TARGET"; fi
    if [ -n "$HMAC_SECRET" ]; then sed -i "s|RISK_HMAC_SECRET=|RISK_HMAC_SECRET=$HMAC_SECRET|" "$TARGET"; fi
    if [ -n "$TV_SECRET" ]; then sed -i "s|TRADINGVIEW_WEBHOOK_SECRET=|TRADINGVIEW_WEBHOOK_SECRET=$TV_SECRET|" "$TARGET"; fi
    if [ -n "$STRIPE_WH" ]; then sed -i "s|STRIPE_WEBHOOK_SECRET=|STRIPE_WEBHOOK_SECRET=$STRIPE_WH|" "$TARGET"; fi
    if [ -n "$STRIPE_KEY" ]; then sed -i "s|STRIPE_SECRET_KEY=|STRIPE_SECRET_KEY=$STRIPE_KEY|" "$TARGET"; fi
    if [ -n "$APP_URL" ]; then sed -i "s|NEXT_PUBLIC_APP_URL=|NEXT_PUBLIC_APP_URL=$APP_URL|" "$TARGET"; fi

    echo ""
    echo -e "${GREEN}✅ Environment configured for deployment${NC}"

    if [ "$PLATFORM" = "1" ]; then
        echo -e "${BLUE}→ Deploy to Vercel:${NC}"
        echo "  1. Install Vercel CLI: npm i -g vercel"
        echo "  2. Run: vercel --env-file $TARGET"
        echo "  3. Or: Push to GitHub → Import in Vercel dashboard"
        echo ""
        echo -e "${BLUE}→ Set env vars manually in Vercel dashboard:${NC}"
        echo "  vercel env add ANTHROPIC_API_KEY"
        echo "  vercel env add NEXT_PUBLIC_SUPABASE_URL"
        echo "  # ... repeat for all vars in $TARGET"
    else
        echo -e "${BLUE}→ Deploy to Railway:${NC}"
        echo "  1. Install Railway CLI: npm i -g @railway/cli"
        echo "  2. Run: railway up"
        echo "  3. Set env vars in Railway dashboard"
    fi
    exit 0
fi

# Interactive mode
echo -e "${YELLOW}Interactive setup${NC}"
echo ""
echo "What environment are you setting up?"
echo "  1) Local development"
echo "  2) Production deployment"
read -p "Choice [1]: " CHOICE
CHOICE="${CHOICE:-1}"

if [ "$CHOICE" = "1" ]; then
    bash "$0" --local
else
    bash "$0" --deploy
fi
