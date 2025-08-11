#!/bin/bash

# Quick VPS Setup Script for Agent Chat UI
# Run this script on a fresh Ubuntu VPS

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 Agent Chat UI - VPS Quick Setup${NC}"
echo -e "${BLUE}===================================${NC}"

# Update system
echo -e "${GREEN}📦 Updating system packages...${NC}"
sudo apt update && sudo apt upgrade -y

# Install required packages
echo -e "${GREEN}📦 Installing required packages...${NC}"
sudo apt install -y curl wget git nano ufw

# Install Docker
echo -e "${GREEN}🐳 Installing Docker...${NC}"
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo systemctl start docker
    sudo systemctl enable docker
    sudo usermod -aG docker $USER
    echo -e "${GREEN}✅ Docker installed successfully${NC}"
else
    echo -e "${YELLOW}⚠️  Docker already installed${NC}"
fi

# Install Docker Compose
echo -e "${GREEN}🐳 Installing Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo -e "${GREEN}✅ Docker Compose installed successfully${NC}"
else
    echo -e "${YELLOW}⚠️  Docker Compose already installed${NC}"
fi

# Setup firewall
echo -e "${GREEN}🔥 Configuring firewall...${NC}"
sudo ufw --force reset
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 3000
sudo ufw --force enable

# Create application directory
echo -e "${GREEN}📁 Setting up application directory...${NC}"
sudo mkdir -p /opt/agent-chat-ui
sudo chown -R $USER:$USER /opt/agent-chat-ui
cd /opt/agent-chat-ui

# Clone repository (you'll need to update this URL)
echo -e "${GREEN}📥 Ready for application deployment...${NC}"
echo -e "${BLUE}===================================${NC}"
echo -e "${GREEN}✅ VPS setup completed successfully!${NC}"
echo -e "${BLUE}===================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo -e "${YELLOW}1. Upload your application files to /opt/agent-chat-ui${NC}"
echo -e "${YELLOW}2. Create .env.production with your configuration${NC}"
echo -e "${YELLOW}3. Run: chmod +x deploy.sh && ./deploy.sh${NC}"
echo ""
echo -e "${BLUE}Useful commands:${NC}"
echo -e "${BLUE}• Check Docker: docker --version${NC}"
echo -e "${BLUE}• Check Compose: docker-compose --version${NC}"
echo -e "${BLUE}• Check firewall: sudo ufw status${NC}"
echo -e "${BLUE}• Application directory: cd /opt/agent-chat-ui${NC}"

# Create a sample environment file
cat > /opt/agent-chat-ui/.env.production.example << EOF
# Production Environment Variables
NODE_ENV=production

# LangGraph API
NEXT_PUBLIC_API_URL=http://your-langgraph-server:2024

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key
EOF

echo -e "${GREEN}📝 Sample .env.production.example created${NC}"
echo -e "${YELLOW}⚠️  Remember to log out and log back in to apply Docker group permissions${NC}"
