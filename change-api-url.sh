#!/bin/bash

# Script to change API URL
# Usage: ./change-api-url.sh <new-url>

if [ -z "$1" ]; then
    echo "❌ Usage: ./change-api-url.sh <new-url>"
    echo "📝 Example: ./change-api-url.sh http://192.168.1.100:2024"
    echo "📝 Example: ./change-api-url.sh https://api.yourdomain.com"
    exit 1
fi

NEW_URL="$1"

echo "🔄 Changing API URL to: $NEW_URL"
echo "=================================="

# Update .env file (development)
if [ -f .env ]; then
    echo "📝 Updating .env..."
    sed -i "s|NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=$NEW_URL|g" .env
    echo "✅ Updated .env"
else
    echo "⚠️  .env not found"
fi

# Update .env.production file
if [ -f .env.production ]; then
    echo "📝 Updating .env.production..."
    sed -i "s|NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=$NEW_URL|g" .env.production
    echo "✅ Updated .env.production"
else
    echo "⚠️  .env.production not found"
fi

# Update .env.example files
if [ -f .env.example ]; then
    sed -i "s|NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=$NEW_URL|g" .env.example
    echo "✅ Updated .env.example"
fi

if [ -f .env.production.example ]; then
    sed -i "s|NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=$NEW_URL|g" .env.production.example
    echo "✅ Updated .env.production.example"
fi

echo ""
echo "✅ API URL changed successfully!"
echo "🔄 Next steps:"
echo ""

# Check if we're in development or production
if docker-compose ps &>/dev/null && docker-compose ps | grep -q "Up"; then
    echo "🐳 Production mode detected. Restarting containers..."
    echo "   Run: ./deploy.sh"
else
    echo "💻 Development mode. Restart your dev server:"
    echo "   Run: npm run dev"
fi

echo ""
echo "📋 Current configuration:"
if [ -f .env ]; then
    echo "Development: $(grep NEXT_PUBLIC_API_URL .env)"
fi
if [ -f .env.production ]; then
    echo "Production:  $(grep NEXT_PUBLIC_API_URL .env.production)"
fi
