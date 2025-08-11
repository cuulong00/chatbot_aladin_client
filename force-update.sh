#!/bin/bash

# Force Update Script - Overwrites all local changes
# Usage: ./force-update.sh

echo "⚠️  Force Update - This will overwrite ALL local changes!"
echo "=================================================="

read -p "Are you sure? All local changes will be lost! (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled"
    exit 1
fi

echo "🔄 Forcing update from repository..."

# Method 1: Reset hard (most common)
echo "📥 Fetching latest changes..."
git fetch origin

echo "🗑️  Discarding local changes..."
git reset --hard origin/main

echo "🧹 Cleaning untracked files..."
git clean -fd

echo "✅ Force update completed!"
echo "📋 All files are now synced with repository"

# Show current status
echo ""
echo "📊 Current status:"
git status
