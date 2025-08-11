# 🚀 Quick Deployment Guide

## 📋 Prerequisites
- Ubuntu VPS (2GB+ RAM, 20GB+ storage) 
- Domain name (optional but recommended)
- Supabase account
- LangGraph server
- Git installed

## 🚀 Quick Clone (For Development)

```bash
# Clone the repository locally
git clone https://github.com/cuulong00/chatbot_client.git
cd chatbot_client

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your configuration

# Run development server
npm run dev
```

## ⚡ Quick Start (5 minutes)

### Option 1: Automated Setup (Recommended)

#### 1. Run VPS Setup Script
```bash
# On your VPS, run:
curl -fsSL https://raw.githubusercontent.com/cuulong00/chatbot_client/main/vps-setup.sh | bash
```

#### 2. Clone Application
```bash
# Create directory and clone the repository
sudo mkdir -p /opt/agent-chat-ui
sudo chown -R $USER:$USER /opt/agent-chat-ui
cd /opt/agent-chat-ui

# Clone from GitHub repository
git clone https://github.com/cuulong00/chatbot_client.git .

# If you get authentication error, run:
# chmod +x setup-git-auth.sh && ./setup-git-auth.sh
```

**⚠️ Git Authentication Note:**
If you encounter authentication errors, GitHub requires Personal Access Token or SSH key (password auth was removed in 2021). Run `./setup-git-auth.sh` for detailed setup instructions.

### Option 2: Manual Setup

#### 1. Install Dependencies
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
sudo apt install docker.io docker-compose -y
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER

# Logout and login again, or run:
newgrp docker
```

#### 2. Clone Application
```bash
# Create directory and clone the repository
sudo mkdir -p /opt/agent-chat-ui
sudo chown -R $USER:$USER /opt/agent-chat-ui
cd /opt/agent-chat-ui

# Clone from GitHub repository
git clone https://github.com/cuulong00/chatbot_client.git .
```

## 🔧 Configuration & Deployment

## 🔧 Configuration & Deployment

### 3. Configure Environment
```bash
# Copy and edit environment file
cp .env.production.example .env.production
nano .env.production
```

**Required values:**
- `NEXT_PUBLIC_API_URL`: Your LangGraph server URL (e.g., http://localhost:2024)
- `NEXT_PUBLIC_SUPABASE_URL`: https://vgdysvsuxaldhonrzktn.supabase.co
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: (Already configured in example)
- `SUPABASE_SERVICE_KEY`: Get from [Supabase Dashboard](https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/settings/api)

**💡 Tip:** Run `./get-supabase-key.sh` for detailed instructions on getting the service key.

### 4. Test Configuration
```bash
# Test all connections and configuration
chmod +x test-connections.sh
./test-connections.sh
```

### 5. Deploy
```bash
# Make scripts executable
chmod +x deploy.sh monitor.sh

# Deploy the application (automatically runs tests first)
./deploy.sh production
```

### 6. Verify
```bash
# Check if running
./monitor.sh

# Test the application
curl http://localhost:3000/api/health
```

## 🔧 Management Commands

```bash
# Check status
./monitor.sh

# View logs
docker-compose logs -f

# Restart application
docker-compose restart

# Stop application
docker-compose down

# Update application
git pull origin main && docker-compose down && docker-compose up -d --build
```

## 🌐 Domain Setup (Optional)

### 1. Point domain to your VPS IP
### 2. Install Nginx
```bash
sudo apt install nginx -y
```

### 3. Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/agent-chat-ui
```

### 4. Add SSL with Let's Encrypt
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

## 🆘 Troubleshooting

### Git Authentication Issues
```bash
# Error: "Support for password authentication was removed"
# Solution: Set up Personal Access Token or SSH key
./setup-git-auth.sh

# Quick PAT setup:
# 1. Go to: https://github.com/settings/tokens
# 2. Generate new token with 'repo' scope
# 3. Use token as password when git prompts

# Quick SSH setup:
ssh-keygen -t ed25519 -C "your_email@example.com"
cat ~/.ssh/id_ed25519.pub  # Add this to GitHub
git remote set-url origin git@github.com:cuulong00/chatbot_client.git
```

### Application won't start
```bash
# Check logs
docker-compose logs agent-chat-ui

# Check environment variables
cat .env.production

# Restart Docker
sudo systemctl restart docker
```

### Port conflicts
```bash
# Check what's using port 3000
sudo lsof -i :3000

# Kill the process if needed
sudo kill -9 <PID>
```

### Permission issues
```bash
# Fix ownership
sudo chown -R $USER:$USER /opt/agent-chat-ui
```

## 📊 Monitoring

### Health Check
```bash
curl http://localhost:3000/api/health
```

### System Resources
```bash
# Quick monitor
./monitor.sh

# Detailed Docker stats
docker stats

# System resources
htop
```

## 🔄 Updates

### Manual Update
```bash
cd /opt/agent-chat-ui
git pull origin main
docker-compose down
docker-compose up -d --build
```

### Automated Updates (Optional)
Set up a cron job for automatic updates:
```bash
# Edit crontab
crontab -e

# Add this line for daily updates at 2 AM
0 2 * * * cd /opt/agent-chat-ui && git pull origin main && docker-compose up -d --build > /tmp/agent-chat-ui-update.log 2>&1
```

## 📞 Support

For issues:
1. Check `./monitor.sh` output
2. Review logs: `docker-compose logs -f`
3. Verify environment variables
4. Check network connectivity to Supabase and LangGraph

## 🔗 Useful Links

- **GitHub Repository**: https://github.com/cuulong00/chatbot_client
- **Application**: http://your-vps-ip:3000
- **Health Check**: http://your-vps-ip:3000/api/health
- **Supabase Dashboard**: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn
- **Logs**: `docker-compose logs -f`
- **Documentation**: See `DEPLOYMENT.md` for detailed instructions
