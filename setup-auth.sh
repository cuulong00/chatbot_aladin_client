#!/bin/bash

# Supabase Authentication Setup Script
echo "🔐 Supabase Authentication Setup"
echo "================================"
echo ""

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "📦 Installing Supabase CLI..."
    npm install -g @supabase/cli
fi

echo "📋 Your current Supabase configuration:"
echo "- Project URL: https://vgdysvsuxaldhonrzktn.supabase.co"
echo "- Project ID: vgdysvsuxaldhonrzktn"
echo ""

echo "🔧 Authentication Configuration Steps:"
echo "======================================"
echo ""
echo "1. Ensure Auth is enabled in your Supabase project:"
echo "   → Go to: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/auth/users"
echo "   → Make sure 'Enable email confirmations' is configured as needed"
echo ""
echo "2. Configure Auth Providers (if needed):"
echo "   → Go to: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/auth/providers"
echo "   → Enable any OAuth providers you want (Google, GitHub, etc.)"
echo ""
echo "3. Set Auth Policies:"
echo "   → Go to: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/auth/policies"
echo "   → Configure Row Level Security (RLS) policies as needed"
echo ""
echo "4. Test Authentication:"
echo "   → Your app will use the configured Supabase Auth"
echo "   → Users can sign up/sign in through the UI"
echo ""

# Check if .env.production exists and has the required keys
if [ -f .env.production ]; then
    source .env.production
    
    echo "✅ Current Auth Configuration Status:"
    echo "-----------------------------------"
    
    if [ -n "$NEXT_PUBLIC_SUPABASE_URL" ] && [ "$NEXT_PUBLIC_SUPABASE_URL" != "your_supabase_project_url" ]; then
        echo "✅ Supabase URL configured"
    else
        echo "❌ Supabase URL needs configuration"
    fi
    
    if [ -n "$NEXT_PUBLIC_SUPABASE_ANON_KEY" ] && [ "$NEXT_PUBLIC_SUPABASE_ANON_KEY" != "your_supabase_anon_key" ]; then
        echo "✅ Supabase Anon Key configured"
    else
        echo "❌ Supabase Anon Key needs configuration"
    fi
    
    if [ -n "$SUPABASE_SERVICE_KEY" ] && [ "$SUPABASE_SERVICE_KEY" != "your_supabase_service_key_here" ]; then
        echo "✅ Supabase Service Key configured"
    else
        echo "❌ Supabase Service Key needs configuration"
        echo "   Run: ./get-supabase-key.sh for instructions"
    fi
else
    echo "❌ .env.production not found"
    echo "   Run: cp .env.production.example .env.production"
fi

echo ""
echo "🧪 Test Authentication:"
echo "======================"
echo "After deploying your app:"
echo "1. Visit your application URL"
echo "2. Try to sign up/sign in"
echo "3. Check Supabase Auth dashboard for user creation"
echo ""
echo "🔗 Useful Links:"
echo "- Auth Users: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/auth/users"
echo "- Auth Settings: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/auth/settings"
echo "- API Keys: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/settings/api"
echo ""
echo "✨ Authentication should work out of the box with your current setup!"
