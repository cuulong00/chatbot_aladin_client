#!/bin/bash

# Complete Setup Script for Agent Chat UI
echo "🚀 Agent Chat UI - Complete Setup"
echo "=================================="
echo ""

# Check Git authentication
echo "🔐 Checking Git Authentication..."
echo "================================="
echo ""

# Test Git access to the repository
echo "Testing access to GitHub repository..."
if git ls-remote https://github.com/cuulong00/chatbot_client.git >/dev/null 2>&1; then
    echo "✅ Git access successful"
else
    echo "❌ Git authentication failed"
    echo ""
    echo "🔧 GitHub Authentication Setup Required:"
    echo "========================================"
    echo ""
    echo "GitHub no longer supports password authentication. You need to use:"
    echo ""
    echo "📋 Option 1: Personal Access Token (Recommended)"
    echo "1. Go to: https://github.com/settings/tokens"
    echo "2. Click 'Generate new token' > 'Generate new token (classic)'"
    echo "3. Set expiration and select scopes: 'repo' (full control)"
    echo "4. Copy the generated token"
    echo "5. Use token as password when prompted by git"
    echo ""
    echo "📋 Option 2: SSH Key (More secure)"
    echo "1. Generate SSH key: ssh-keygen -t ed25519 -C 'your_email@example.com'"
    echo "2. Add to SSH agent: ssh-add ~/.ssh/id_ed25519"
    echo "3. Copy public key: cat ~/.ssh/id_ed25519.pub"
    echo "4. Add to GitHub: https://github.com/settings/ssh/new"
    echo "5. Use SSH URL: git@github.com:cuulong00/chatbot_client.git"
    echo ""
    echo "📋 Option 3: Use Public Clone (Read-only)"
    echo "If you don't need to push changes, you can continue with read-only access."
    echo ""
    read -p "Continue with read-only access? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "⏸️  Setup stopped. Please configure Git authentication first."
        echo "� Run: ./setup-git-auth.sh for detailed setup instructions"
        echo "�📖 More info: https://docs.github.com/en/authentication"
        exit 1
    fi
    echo "⚠️  Continuing with read-only access..."
fi

echo ""

# Make all scripts executable
echo "📝 Making scripts executable..."
chmod +x deploy.sh monitor.sh test-connections.sh get-supabase-key.sh setup-auth.sh vps-setup.sh setup-git-auth.sh

echo ""
echo "🔧 Setup Steps:"
echo "==============="
echo ""

# Step 1: Environment Configuration
echo "1️⃣  Environment Configuration"
echo "-----------------------------"
if [ ! -f .env.production ]; then
    echo "Creating .env.production from example..."
    cp .env.production.example .env.production
    echo "✅ Created .env.production"
else
    echo "✅ .env.production already exists"
fi

echo ""
echo "📋 Current configuration status:"
source .env.production

# Check SUPABASE_SERVICE_KEY
if [ "$SUPABASE_SERVICE_KEY" = "your_supabase_service_key_here" ]; then
    echo "⚠️  SUPABASE_SERVICE_KEY needs to be configured"
    echo "   Run: ./get-supabase-key.sh for instructions"
else
    echo "✅ SUPABASE_SERVICE_KEY is configured"
fi

# Check API URL
if [[ "$NEXT_PUBLIC_API_URL" == *"localhost:2024"* ]]; then
    echo "✅ LangGraph API URL is set to localhost:2024"
else
    echo "ℹ️  LangGraph API URL: $NEXT_PUBLIC_API_URL"
fi

echo ""

# Step 2: Connection Tests
echo "2️⃣  Connection Tests"
echo "-------------------"
echo "Testing all connections and configuration..."
if ./test-connections.sh; then
    echo "✅ All connection tests passed!"
else
    echo "❌ Some connection tests failed. Please check the output above."
    echo ""
    echo "📋 Common issues:"
    echo "- SUPABASE_SERVICE_KEY not configured (run: ./get-supabase-key.sh)"
    echo "- LangGraph server not running at $NEXT_PUBLIC_API_URL"
    echo "- Docker not installed or not running"
    echo ""
    echo "🔧 Fix the issues and run this script again, or proceed manually with:"
    echo "   ./deploy.sh production"
    exit 1
fi

echo ""

# Step 3: Deployment
echo "3️⃣  Deployment"
echo "-------------"
read -p "Ready to deploy? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 Starting deployment..."
    ./deploy.sh production
else
    echo "⏸️  Deployment skipped. Run manually with: ./deploy.sh production"
fi

echo ""
echo "✨ Setup Complete!"
echo "================="
echo ""
echo "📚 Useful Commands:"
echo "- Test connections: ./test-connections.sh"
echo "- Deploy: ./deploy.sh production"
echo "- Monitor: ./monitor.sh"
echo "- Get Supabase key: ./get-supabase-key.sh"
echo "- Setup auth: ./setup-auth.sh"
echo "- Setup Git auth: ./setup-git-auth.sh"
echo ""
echo "🌐 If deployed successfully, visit: http://localhost:3000"
echo "📖 For more details, see: DEPLOYMENT.md and QUICKSTART.md"
