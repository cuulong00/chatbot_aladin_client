# 🚀 Deployment Guide - Agent Chat UI

## Prerequisites

### 1. VPS Requirements
- **OS**: Ubuntu 20.04 or later
- **RAM**: Minimum 2GB (Recommended 4GB+)
- **Storage**: 20GB+ free space
- **CPU**: 2+ cores recommended

### 2. Required Software
- Docker & Docker Compose
- Git
- curl (for health checks)

## 🛠️ VPS Setup Instructions

### Step 1: Connect to your VPS
```bash
ssh root@your-vps-ip
# or
ssh ubuntu@your-vps-ip
```

### Step 2: Update system
```bash
sudo apt update && sudo apt upgrade -y
```

### Step 3: Install Docker
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker

# Add user to docker group (optional)
sudo usermod -aG docker $USER
newgrp docker
```

### Step 4: Install Docker Compose
```bash
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### Step 5: Install Git
```bash
sudo apt install git -y
```

## 📥 Application Deployment

### Step 1: Clone the repository
```bash
cd /opt
sudo git clone https://github.com/your-username/agent-chat-ui.git
cd agent-chat-ui
sudo chown -R $USER:$USER .
```

### Step 2: Configure environment
```bash
# Copy example environment file
cp .env.production.example .env.production

# Edit with your actual values
nano .env.production
```

**Required environment variables:**
```bash
# Production Environment Variables
NODE_ENV=production

# LangGraph API (Replace with your actual LangGraph server)
NEXT_PUBLIC_API_URL=http://your-langgraph-server.com:2024

# Supabase Configuration (Already configured for your project)
NEXT_PUBLIC_SUPABASE_URL=https://vgdysvsuxaldhonrzktn.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnZHlzdnN1eGFsZGhvbnJ6a3RuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5MzAxMTcsImV4cCI6MjA2NzUwNjExN30.pu0dTmaLX3mKk8a568WcNPG3CPQA0MUPtKbl5l8DaLo"
SUPABASE_SERVICE_KEY=your_supabase_service_key_here # Get from https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn/settings/api
```

### Step 3: Make deployment script executable
```bash
chmod +x deploy.sh
```

### Step 4: Deploy the application
```bash
./deploy.sh production
```

## 🔧 Configuration Options

### Environment Variables
Create `.env.production` with these required variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | LangGraph server URL | `http://localhost:2024` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://vgdysvsuxaldhonrzktn.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | `eyJhbGciOiJIUzI1...` (pre-configured) |
| `SUPABASE_SERVICE_KEY` | Supabase service key | `eyJhbGciOiJIUzI1...` (get from dashboard) |

### Docker Compose Configuration
The `docker-compose.yml` includes:
- **Port mapping**: 3000:3000
- **Environment variables** from `.env.production`
- **Health checks** for monitoring
- **Restart policy**: unless-stopped
- **Network isolation**

## 🚦 Managing the Application

### Start the application
```bash
docker-compose up -d
```

### Stop the application
```bash
docker-compose down
```

### View logs
```bash
# Follow logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f agent-chat-ui
```

### Restart the application
```bash
docker-compose restart
```

### Update the application
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## 🏥 Health Monitoring

### Check application health
```bash
curl http://localhost:3000/api/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-01-08T12:00:00.000Z",
  "uptime": 123.456,
  "environment": "production",
  "version": "1.0.0"
}
```

### Monitor with Docker
```bash
# Check container status
docker-compose ps

# Check container health
docker inspect --format='{{.State.Health.Status}}' agent-chat-ui
```

## 🌐 Reverse Proxy Setup (Nginx)

### Install Nginx
```bash
sudo apt install nginx -y
```

### Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/agent-chat-ui
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable the site
```bash
sudo ln -s /etc/nginx/sites-available/agent-chat-ui /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 🔒 SSL Setup with Let's Encrypt

### Install Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
```

### Get SSL certificate
```bash
sudo certbot --nginx -d your-domain.com
```

## 🔥 Firewall Configuration

### Configure UFW
```bash
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

## 📊 Monitoring & Logs

### System monitoring
```bash
# Check disk usage
df -h

# Check memory usage
free -m

# Check Docker stats
docker stats
```

### Application logs
```bash
# View all logs
docker-compose logs

# Follow logs in real-time
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100
```

## 🆘 Troubleshooting

### Common issues:

#### 1. Port already in use
```bash
# Find process using port 3000
sudo lsof -i :3000
# Kill the process
sudo kill -9 <PID>
```

#### 2. Permission denied
```bash
# Fix ownership
sudo chown -R $USER:$USER /opt/agent-chat-ui
```

#### 3. Container won't start
```bash
# Check logs
docker-compose logs agent-chat-ui

# Check Docker daemon
sudo systemctl status docker
```

#### 4. Environment variables not loaded
```bash
# Verify .env.production exists and has correct values
cat .env.production

# Restart with fresh environment
docker-compose down
docker-compose up -d
```

## 🔄 Backup & Recovery

### Backup configuration
```bash
# Backup environment and compose files
tar -czf agent-chat-ui-backup-$(date +%Y%m%d).tar.gz .env.production docker-compose.yml
```

### Recovery
```bash
# Restore from backup
tar -xzf agent-chat-ui-backup-YYYYMMDD.tar.gz
```

## 📈 Performance Optimization

### For production use:
1. **Increase container resources** in docker-compose.yml
2. **Set up monitoring** with tools like Prometheus/Grafana
3. **Configure log rotation** to prevent disk space issues
4. **Set up automated backups**
5. **Monitor resource usage** regularly

## 🎯 Quick Commands Summary

```bash
# Deploy
./deploy.sh production

# Check status
docker-compose ps

# View logs
docker-compose logs -f

# Restart
docker-compose restart

# Update
git pull && docker-compose down && docker-compose up -d --build

# Health check
curl http://localhost:3000/api/health
```

## 🆘 Support

If you encounter issues:
1. Check the logs: `docker-compose logs -f`
2. Verify environment variables in `.env.production`
3. Ensure all required services (Supabase, LangGraph) are accessible
4. Check firewall and network settings
