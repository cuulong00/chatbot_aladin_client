#!/bin/bash

# Agent Chat UI Deployment Script
# Usage: ./deploy.sh [environment]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default environment
ENVIRONMENT=${1:-production}

echo -e "${GREEN}🚀 Starting deployment for $ENVIRONMENT environment...${NC}"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi

# Check if .env.production exists
if [ ! -f ".env.production" ]; then
    echo -e "${YELLOW}⚠️  .env.production not found. Please create it from .env.production.example${NC}"
    echo -e "${YELLOW}   cp .env.production.example .env.production${NC}"
    echo -e "${YELLOW}   Then edit .env.production with your actual values.${NC}"
    exit 1
fi

# Validate required environment variables
echo -e "${GREEN}🔍 Running connection tests...${NC}"

# Make test script executable and run it
chmod +x test-connections.sh
if ! ./test-connections.sh; then
    echo -e "${RED}❌ Connection tests failed. Please fix the issues before deploying.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All connection tests passed!${NC}"

# Stop existing containers
echo -e "${GREEN}🛑 Stopping existing containers...${NC}"
docker-compose down 2>/dev/null || true

# Build and start the application
echo -e "${GREEN}🔨 Building Docker image...${NC}"
docker-compose build --no-cache

echo -e "${GREEN}🏃 Starting application...${NC}"
docker-compose up -d

# Wait for the application to be ready
echo -e "${GREEN}⏳ Waiting for application to be ready...${NC}"
sleep 30

# Check if the application is running
if docker-compose ps | grep -q "agent-chat-ui.*Up"; then
    echo -e "${GREEN}✅ Container started successfully!${NC}"
    
    # Test health endpoint
    echo -e "${GREEN}🏥 Testing health endpoint...${NC}"
    for i in {1..10}; do
        if curl -f -s http://localhost:3000/api/health > /dev/null; then
            echo -e "${GREEN}✅ Application is healthy!${NC}"
            break
        else
            if [ $i -eq 10 ]; then
                echo -e "${YELLOW}⚠️  Health check timeout, but container is running${NC}"
            else
                echo -e "${YELLOW}⏳ Waiting for health check... ($i/10)${NC}"
                sleep 5
            fi
        fi
    done
    
    echo -e "${BLUE}=================================${NC}"
    echo -e "${GREEN}🎉 Deployment successful!${NC}"
    echo -e "${BLUE}=================================${NC}"
    echo -e "${GREEN}🌐 Application is running at: http://localhost:3000${NC}"
    echo -e "${GREEN}🏥 Health check: http://localhost:3000/api/health${NC}"
    echo -e "${GREEN}📊 Check logs with: docker-compose logs -f${NC}"
    echo -e "${GREEN}� Monitor with: ./monitor.sh${NC}"
    echo -e "${GREEN}�🛑 Stop with: docker-compose down${NC}"
else
    echo -e "${RED}❌ Deployment failed. Container is not running.${NC}"
    echo -e "${YELLOW}📋 Check logs with: docker-compose logs${NC}"
    exit 1
fi
