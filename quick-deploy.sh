#!/bin/bash

# Quick Deploy Script - One command deployment
# Usage: ./quick-deploy.sh

echo "⚡ Quick Deploy - Agent Chat UI"
echo "=============================="

# Pull latest code
echo "📥 Force pulling latest code..."
git fetch origin && git reset --hard origin/main

# Build and deploy
echo "🔨 Building and deploying..."
docker-compose down
docker-compose up -d --build

echo "⏳ Waiting for startup..."
sleep 10

# Check if running
if docker-compose ps | grep -q "Up"; then
    echo "✅ Deployed successfully!"
    echo "🌐 Visit: http://localhost:3000"
else
    echo "❌ Deployment failed"
    docker-compose logs
fi
