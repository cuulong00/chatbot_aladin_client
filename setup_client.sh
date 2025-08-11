#!/bin/bash

# Git Authentication Setup Script
echo "🔐 Git Authentication Setup for GitHub"
echo "======================================"
echo ""

echo "GitHub requires authentication via Personal Access Token or SSH Key."
echo "Password authentication was removed on August 13, 2021."
echo ""

# Check current Git configuration
echo "📋 Current Git Configuration:"
echo "-----------------------------"
git config --get user.name && echo "✅ Git username configured" || echo "❌ Git username not set"
git config --get user.email && echo "✅ Git email configured" || echo "❌ Git email not set"

echo ""

# Test repository access
echo "🧪 Testing Repository Access:"
echo "-----------------------------"
if git ls-remote https://github.com/cuulong00/subgraph_chat_client.git HEAD >/dev/null 2>&1; then
    echo "✅ Repository accessible (read-only)"
else
    echo "❌ Repository not accessible"
fi

echo ""

echo "🔧 Setup Options:"
echo "================="
echo ""

echo "1️⃣  Personal Access Token (PAT) - Recommended"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Steps:"
echo "1. Go to: https://github.com/settings/tokens"
echo "2. Click 'Generate new token' → 'Generate new token (classic)'"
echo "3. Give it a name: 'Agent Chat UI Deploy'"
echo "4. Set expiration (90 days recommended)"
echo "5. Select scopes: ☑️ repo (Full control of private repositories)"
echo "6. Click 'Generate token'"
echo "7. Copy the token (starts with ghp_...)"
echo ""
echo "💡 When git asks for password, use the token instead!"
echo ""

echo "2️⃣  SSH Key Setup (More Secure)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
read -p "Would you like to set up SSH key now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "Setting up SSH key..."
    
    # Check if SSH key already exists
    if [ -f ~/.ssh/id_ed25519 ]; then
        echo "⚠️  SSH key already exists at ~/.ssh/id_ed25519"
        echo "Your public key:"
        cat ~/.ssh/id_ed25519.pub
    else
        echo "Generating new SSH key..."
        read -p "Enter your GitHub email: " email
        ssh-keygen -t ed25519 -C "$email" -f ~/.ssh/id_ed25519 -N ""
        
        # Start SSH agent and add key
        eval "$(ssh-agent -s)"
        ssh-add ~/.ssh/id_ed25519
        
        echo "✅ SSH key generated!"
        echo ""
        echo "📋 Your public key (copy this to GitHub):"
        echo "════════════════════════════════════════"
        cat ~/.ssh/id_ed25519.pub
        echo "════════════════════════════════════════"
    fi
    
    echo ""
    echo "📝 Next steps:"
    echo "1. Copy the public key above"
    echo "2. Go to: https://github.com/settings/ssh/new"
    echo "3. Paste the key and give it a title"
    echo "4. Click 'Add SSH key'"
    echo ""
    echo "🧪 Test SSH connection:"
    echo "ssh -T git@github.com"
    echo ""
    echo "🔄 Update your git remote to use SSH:"
    echo "git remote set-url origin git@github.com:cuulong00/subgraph_chat_client.git"
    
else
    echo "⏭️  SSH setup skipped"
fi

echo ""

echo "3️⃣  Configure Git User (if needed)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if ! git config --get user.name >/dev/null; then
    read -p "Enter your Git username: " username
    git config --global user.name "$username"
    echo "✅ Git username configured"
fi

if ! git config --get user.email >/dev/null; then
    read -p "Enter your Git email: " email
    git config --global user.email "$email"
    echo "✅ Git email configured"
fi

echo ""

echo "4️⃣  Test Setup"
echo "━━━━━━━━━━━━━━━"
echo "Testing repository access..."

# Test HTTPS access
if git ls-remote https://github.com/cuulong00/subgraph_chat_client.git HEAD >/dev/null 2>&1; then
    echo "✅ HTTPS access: Working"
else
    echo "❌ HTTPS access: Failed (need PAT for private repos)"
fi

# Test SSH access (if SSH key exists)
if [ -f ~/.ssh/id_ed25519 ]; then
    if git ls-remote git@github.com:cuulong00/subgraph_chat_client.git HEAD >/dev/null 2>&1; then
        echo "✅ SSH access: Working"
    else
        echo "❌ SSH access: Failed (check SSH key setup)"
    fi
fi

echo ""
echo "📚 Quick Commands:"
echo "=================="
echo ""
echo "# Clone with HTTPS (use PAT as password):"
echo "git clone https://github.com/cuulong00/subgraph_chat_client.git"
echo ""
echo "# Clone with SSH:"
echo "git clone git@github.com:cuulong00/subgraph_chat_client.git"
echo ""
echo "# Switch existing repo to SSH:"
echo "git remote set-url origin git@github.com:cuulong00/subgraph_chat_client.git"
echo ""
echo "# Test SSH connection:"
echo "ssh -T git@github.com"
echo ""

echo "✨ Authentication setup complete!"
echo "Run ./setup.sh again after configuring authentication."
