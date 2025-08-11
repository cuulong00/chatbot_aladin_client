#!/bin/bash

# Simple Setup Script for Agent Chat UI
# Usage: ./setup.sh

echo "🚀 Agent Chat UI - Simple Setup"
echo "==============================="
echo ""

# 1. Create environment file if not exists
if [ ! -f .env.production ]; then
    echo "📝 Creating .env.production..."
    cp .env.production.example .env.production
    echo "✅ Created .env.production from example"
    echo ""
    echo "⚠️  Please edit .env.production with your actual values:"
    echo "- SUPABASE_SERVICE_KEY (get from Supabase Dashboard)"
    echo "- NEXT_PUBLIC_API_URL (your LangGraph server URL)"
    echo ""
    echo "Then run: ./deploy.sh"
    exit 0
else
    echo "✅ .env.production already exists"
fi

# 2. Make scripts executable
chmod +x deploy.sh monitor.sh

# 3. Deploy
echo ""
echo "🚀 Ready to deploy!"
read -p "Deploy now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    ./deploy.sh
else
    echo "Run ./deploy.sh when ready"
fi
