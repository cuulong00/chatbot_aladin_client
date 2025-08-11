#!/bin/bash

# Troubleshooting and Log Analysis Script
echo "🔍 Agent Chat UI - Troubleshooting"
echo "=================================="
echo ""

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running!"
    echo "🔧 Start Docker with: sudo systemctl start docker"
    exit 1
fi

echo "📊 System Status:"
echo "=================="

# Docker status
echo "🐳 Docker Containers:"
docker-compose ps

echo ""
echo "💾 Docker Images:"
docker images | grep agent-chat-ui

echo ""
echo "🌐 Port Usage:"
sudo lsof -i :3000 | head -10

echo ""
echo "📝 Recent Logs (last 50 lines):"
echo "==============================="
docker-compose logs --tail=50 agent-chat-ui

echo ""
echo "🔍 Health Check:"
echo "================"

# Test health endpoint
health_response=$(curl -s -w "%{http_code}" -o /tmp/health_response "http://localhost:3000/api/health" 2>/dev/null)
if [ "$health_response" = "200" ]; then
    echo "✅ Application health: OK"
    echo "📋 Health response:"
    cat /tmp/health_response
    rm -f /tmp/health_response
else
    echo "❌ Application health: FAILED (HTTP: $health_response)"
fi

echo ""
echo "🔧 Environment Check:"
echo "====================="

if [ -f .env.production ]; then
    echo "✅ .env.production exists"
    source .env.production
    
    # Check key variables (without exposing secrets)
    if [ -n "$NEXT_PUBLIC_API_URL" ]; then
        echo "✅ NEXT_PUBLIC_API_URL: $NEXT_PUBLIC_API_URL"
    else
        echo "❌ NEXT_PUBLIC_API_URL: Missing"
    fi
    
    if [ -n "$NEXT_PUBLIC_SUPABASE_URL" ]; then
        echo "✅ NEXT_PUBLIC_SUPABASE_URL: $NEXT_PUBLIC_SUPABASE_URL"
    else
        echo "❌ NEXT_PUBLIC_SUPABASE_URL: Missing"
    fi
    
    if [ -n "$SUPABASE_SERVICE_KEY" ] && [ "$SUPABASE_SERVICE_KEY" != "your_supabase_service_key_here" ]; then
        echo "✅ SUPABASE_SERVICE_KEY: Configured"
    else
        echo "❌ SUPABASE_SERVICE_KEY: Missing or placeholder"
    fi
else
    echo "❌ .env.production: Missing"
fi

echo ""
echo "🛠️  Common Solutions:"
echo "===================="
echo ""
echo "📋 If the app won't start:"
echo "- Check logs above for specific errors"
echo "- Ensure all environment variables are set"
echo "- Run: ./test-connections.sh"
echo ""
echo "📋 If health check fails:"
echo "- Wait a bit longer (app might be starting)"
echo "- Check if port 3000 is blocked by firewall"
echo "- Restart: docker-compose restart"
echo ""
echo "📋 If Supabase errors:"
echo "- Verify SUPABASE_SERVICE_KEY is set correctly"
echo "- Run: ./get-supabase-key.sh"
echo "- Check Supabase project is active"
echo ""
echo "📋 If LangGraph connection fails:"
echo "- Ensure LangGraph server is running at: $NEXT_PUBLIC_API_URL"
echo "- Check network connectivity"
echo "- Verify LANGSMITH_API_KEY if using deployed server"
echo ""
echo "🔧 Useful Commands:"
echo "- Restart app: docker-compose restart"
echo "- Rebuild app: docker-compose down && docker-compose up -d --build"
echo "- View live logs: docker-compose logs -f agent-chat-ui"
echo "- Check this again: ./troubleshoot.sh"
