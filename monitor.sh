#!/bin/bash

# Agent Chat UI Monitoring Script

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
APP_URL="http://localhost:3000"
HEALTH_ENDPOINT="$APP_URL/api/health"
CONTAINER_NAME="agent-chat-ui"

echo -e "${BLUE}🔍 Agent Chat UI - System Monitor${NC}"
echo -e "${BLUE}=================================${NC}"

# Check Docker service
echo -e "${GREEN}🐳 Docker Service Status:${NC}"
if systemctl is-active --quiet docker; then
    echo -e "${GREEN}✅ Docker is running${NC}"
else
    echo -e "${RED}❌ Docker is not running${NC}"
    exit 1
fi

# Check container status
echo -e "\n${GREEN}📦 Container Status:${NC}"
if docker ps | grep -q "$CONTAINER_NAME"; then
    echo -e "${GREEN}✅ Container is running${NC}"
    
    # Container details
    echo -e "\n${BLUE}Container Details:${NC}"
    docker ps --filter "name=$CONTAINER_NAME" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    
    # Resource usage
    echo -e "\n${BLUE}Resource Usage:${NC}"
    docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}" "$CONTAINER_NAME"
else
    echo -e "${RED}❌ Container is not running${NC}"
    echo -e "\n${YELLOW}Attempting to start container...${NC}"
    docker-compose up -d
fi

# Health check
echo -e "\n${GREEN}🏥 Application Health Check:${NC}"
if command -v curl &> /dev/null; then
    if curl -f -s "$HEALTH_ENDPOINT" > /dev/null; then
        echo -e "${GREEN}✅ Application is healthy${NC}"
        
        # Get health details
        HEALTH_DATA=$(curl -s "$HEALTH_ENDPOINT")
        echo -e "${BLUE}Health Details:${NC}"
        echo "$HEALTH_DATA" | python3 -m json.tool 2>/dev/null || echo "$HEALTH_DATA"
    else
        echo -e "${RED}❌ Application health check failed${NC}"
        echo -e "${YELLOW}💡 Check application logs: docker-compose logs -f${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  curl not available, skipping health check${NC}"
fi

# System resources
echo -e "\n${GREEN}💻 System Resources:${NC}"
echo -e "${BLUE}Memory Usage:${NC}"
free -h

echo -e "\n${BLUE}Disk Usage:${NC}"
df -h / | grep -v Filesystem

echo -e "\n${BLUE}CPU Load:${NC}"
uptime

# Docker system info
echo -e "\n${GREEN}🐳 Docker System Info:${NC}"
echo -e "${BLUE}Images:${NC}"
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedSince}}" | head -10

echo -e "\n${BLUE}Volumes:${NC}"
docker volume ls

# Log summary
echo -e "\n${GREEN}📄 Recent Logs (last 10 lines):${NC}"
docker-compose logs --tail=10 "$CONTAINER_NAME" 2>/dev/null || echo "No logs available"

# Network check
echo -e "\n${GREEN}🌐 Network Status:${NC}"
if nc -z localhost 3000; then
    echo -e "${GREEN}✅ Port 3000 is accessible${NC}"
else
    echo -e "${RED}❌ Port 3000 is not accessible${NC}"
fi

echo -e "\n${BLUE}=================================${NC}"
echo -e "${GREEN}✅ Monitoring completed${NC}"
echo -e "${BLUE}=================================${NC}"

# Quick actions
echo -e "\n${YELLOW}Quick Actions:${NC}"
echo -e "${YELLOW}• View logs: docker-compose logs -f${NC}"
echo -e "${YELLOW}• Restart app: docker-compose restart${NC}"
echo -e "${YELLOW}• Stop app: docker-compose down${NC}"
echo -e "${YELLOW}• Health check: curl $HEALTH_ENDPOINT${NC}"
