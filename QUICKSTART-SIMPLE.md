# 🚀 Quick Start Guide

## ⚡ Simple Deploy (30 seconds)

```bash
# Clone and deploy in one go
git clone https://github.com/cuulong00/chatbot_client.git
cd chatbot_client
chmod +x quick-deploy.sh
./quick-deploy.sh
```

## 📋 Manual Steps

### 1. Clone Repository
```bash
git clone https://github.com/cuulong00/chatbot_client.git
cd chatbot_client
```

### 2. Configure Environment (Optional)
```bash
# Copy environment file
cp .env.production.example .env.production

# Edit with your values (only if needed)
nano .env.production
```

### 3. Deploy
```bash
chmod +x deploy.sh
./deploy.sh
```

### 4. Verify
```bash
# Check status
docker-compose ps

# Test app
curl http://localhost:3000/api/health

# Or visit: http://localhost:3000
```

## 🔧 Management

```bash
# View logs
docker-compose logs -f

# Restart
docker-compose restart

# Stop
docker-compose down

# Update and redeploy
./deploy.sh
```

## 🆘 Troubleshooting

### App won't start
```bash
# Check logs
docker-compose logs

# Check environment
cat .env.production

# Restart Docker
sudo systemctl restart docker
```

### Git authentication error
```bash
# Use Personal Access Token instead of password
# Get token from: https://github.com/settings/tokens
# Use token as password when prompted
```

## 🔗 Links

- **App**: http://localhost:3000
- **Health**: http://localhost:3000/api/health
- **Supabase**: https://supabase.com/dashboard/project/vgdysvsuxaldhonrzktn
