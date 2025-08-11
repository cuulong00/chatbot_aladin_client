#!/bin/bash

# Quick Build and Test Script
# Usage: ./build-and-test.sh

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔨 Agent Chat UI - Build and Test${NC}"
echo -e "${BLUE}=================================${NC}"

# Check if .env.production exists
if [ ! -f ".env.production" ]; then
    echo -e "${RED}❌ .env.production not found${NC}"
    exit 1
fi

# Validate required environment variables
echo -e "${GREEN}🔍 Validating environment variables...${NC}"
source .env.production

if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
    echo -e "${RED}❌ NEXT_PUBLIC_SUPABASE_URL is not set${NC}"
    exit 1
fi

if [ -z "$NEXT_PUBLIC_SUPABASE_ANON_KEY" ]; then
    echo -e "${RED}❌ NEXT_PUBLIC_SUPABASE_ANON_KEY is not set${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Environment variables validated${NC}"

# Build the Docker image
echo -e "${GREEN}🔨 Building Docker image...${NC}"
docker-compose build --no-cache

# Start the container
echo -e "${GREEN}🚀 Starting container...${NC}"
docker-compose up -d

# Wait for the application to start
echo -e "${GREEN}⏳ Waiting for application to start...${NC}"
sleep 30

# Test the application
echo -e "${GREEN}🧪 Testing application...${NC}"

# Check if container is running
if docker-compose ps | grep -q "agent-chat-ui.*Up"; then
    echo -e "${GREEN}✅ Container is running${NC}"
else
    echo -e "${RED}❌ Container failed to start${NC}"
    echo -e "${YELLOW}📋 Container logs:${NC}"
    docker-compose logs
    exit 1
fi

# Test health endpoint
echo -e "${GREEN}🏥 Testing health endpoint...${NC}"
if curl -f -s http://localhost:3000/api/health > /dev/null; then
    echo -e "${GREEN}✅ Health check passed${NC}"
    
    # Show health details
    echo -e "${BLUE}📊 Health Details:${NC}"
    curl -s http://localhost:3000/api/health | python3 -m json.tool 2>/dev/null || curl -s http://localhost:3000/api/health
else
    echo -e "${RED}❌ Health check failed${NC}"
    echo -e "${YELLOW}📋 Application logs:${NC}"
    docker-compose logs --tail=50
    exit 1
fi

# Test main page
echo -e "${GREEN}🌐 Testing main page...${NC}"
if curl -f -s http://localhost:3000 > /dev/null; then
    echo -e "${GREEN}✅ Main page is accessible${NC}"
else
    echo -e "${RED}❌ Main page is not accessible${NC}"
    exit 1
fi

echo -e "${BLUE}=================================${NC}"
echo -e "${GREEN}🎉 Build and test completed successfully!${NC}"
echo -e "${BLUE}=================================${NC}"

echo -e "\n${YELLOW}📋 Application Info:${NC}"
echo -e "${YELLOW}• URL: http://localhost:3000${NC}"
echo -e "${YELLOW}• Health: http://localhost:3000/api/health${NC}"
echo -e "${YELLOW}• Logs: docker-compose logs -f${NC}"
echo -e "${YELLOW}• Stop: docker-compose down${NC}"

# Show resource usage
echo -e "\n${BLUE}📊 Resource Usage:${NC}"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}" agent-chat-ui
