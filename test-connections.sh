#!/bin/bash

# Test all connections and configuration
echo "🔍 Testing Agent Chat UI Configuration & Connections"
echo "===================================================="
echo ""

# Check if .env.production exists
if [ ! -f .env.production ]; then
    echo "❌ .env.production file not found!"
    echo "   Run: cp .env.production.example .env.production"
    echo "   Then edit the file with your configuration"
    exit 1
fi

# Source environment variables
source .env.production

echo "📋 Configuration Check:"
echo "----------------------"

# Check required environment variables
check_env() {
    local var_name=$1
    local var_value=${!var_name}
    
    if [ -z "$var_value" ]; then
        echo "❌ $var_name: MISSING"
        return 1
    elif [ "$var_value" = "your_supabase_service_key_here" ] || [ "$var_value" = "your_langgraph_server.com" ]; then
        echo "⚠️  $var_name: PLACEHOLDER (needs to be updated)"
        return 1
    else
        echo "✅ $var_name: Configured"
        return 0
    fi
}

# Check all required variables
all_good=true
check_env "NEXT_PUBLIC_API_URL" || all_good=false
check_env "NEXT_PUBLIC_SUPABASE_URL" || all_good=false
check_env "NEXT_PUBLIC_SUPABASE_ANON_KEY" || all_good=false
check_env "SUPABASE_SERVICE_KEY" || all_good=false

echo ""

if [ "$all_good" = false ]; then
    echo "❌ Configuration incomplete. Please update .env.production"
    echo "💡 Run ./get-supabase-key.sh for help getting the service key"
    exit 1
fi

echo "🌐 Connection Tests:"
echo "-------------------"

# Test Supabase connection
echo -n "Testing Supabase connection... "
supabase_response=$(curl -s -w "%{http_code}" -o /dev/null \
    -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
    -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
    "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/" 2>/dev/null)

if [ "$supabase_response" = "200" ]; then
    echo "✅ Supabase OK"
else
    echo "❌ Supabase connection failed (HTTP: $supabase_response)"
fi

# Test LangGraph server connection
echo -n "Testing LangGraph server connection... "
langgraph_response=$(curl -s -w "%{http_code}" -o /dev/null "$NEXT_PUBLIC_API_URL/health" 2>/dev/null)

if [ "$langgraph_response" = "200" ]; then
    echo "✅ LangGraph server OK"
elif [ "$langgraph_response" = "000" ]; then
    echo "❌ LangGraph server unreachable (check URL: $NEXT_PUBLIC_API_URL)"
else
    echo "⚠️  LangGraph server responded with HTTP: $langgraph_response"
fi

echo ""

# Test Docker
echo "🐳 Docker Status:"
echo "----------------"
if command -v docker &> /dev/null; then
    if docker info &> /dev/null; then
        echo "✅ Docker is running"
        
        # Check if application is already running
        if docker-compose ps | grep -q "agent-chat-ui.*Up"; then
            echo "✅ Application is running"
            echo ""
            echo "🏃 Application Health:"
            echo "---------------------"
            health_response=$(curl -s -w "%{http_code}" -o /dev/null "http://localhost:3000/api/health" 2>/dev/null)
            if [ "$health_response" = "200" ]; then
                echo "✅ Application health check passed"
                echo "🎉 Your application is ready! Visit: http://localhost:3000"
            else
                echo "❌ Application health check failed"
                echo "📋 Check logs: docker-compose logs agent-chat-ui"
            fi
        else
            echo "⚠️  Application not running"
            echo "🚀 To start: ./deploy.sh production"
        fi
    else
        echo "❌ Docker daemon not running"
        echo "🔧 Start Docker: sudo systemctl start docker"
    fi
else
    echo "❌ Docker not installed"
    echo "📦 Install: sudo apt install docker.io docker-compose -y"
fi

echo ""

if [ "$all_good" = true ]; then
    echo "✅ All configuration checks passed!"
    echo "🚀 Ready to deploy with: ./deploy.sh production"
else
    echo "❌ Please fix configuration issues before deploying"
fi
