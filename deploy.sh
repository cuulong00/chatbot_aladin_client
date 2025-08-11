#!/bin/bash

# Simple Agent Chat UI Deployment Script
# Usage: ./deploy.sh

set -e

echo "🚀 Starting deployment..."

# 1. Force pull latest code from remote repo (overwrites all local files)
echo "📥 Force pulling latest code from subgraph_chat_client/main..."
REMOTE_REPO="git@github.com:cuulong00/subgraph_chat_client.git"
BRANCH="main"
git remote remove origin 2>/dev/null || true
git remote add origin $REMOTE_REPO
git fetch origin $BRANCH
git reset --hard origin/$BRANCH

# 2. Check if .env.production exists
if [ ! -f ".env.production" ]; then
    echo "⚠️  .env.production not found. Creating from example..."
    cp .env.production.example .env.production
    echo "📝 Please edit .env.production with your actual values"
    exit 1
fi

# 3. Stop existing containers
echo "🛑 Stopping existing containers..."
docker-compose down

# 4. Build and start
echo "🔨 Building and starting containers..."
docker-compose up -d --build

# 5. Wait for health check
echo "⏳ Waiting for application to be ready..."
sleep 15

# 6. Check if healthy
if curl -f -s http://localhost:3000/api/health > /dev/null; then
    echo "✅ Deployment successful!"
    echo "🌐 Application is running at: http://localhost:3000"
else
    echo "❌ Health check failed. Check logs:"
    echo "docker-compose logs -f"
fi
