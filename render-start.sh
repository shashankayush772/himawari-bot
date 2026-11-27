#!/bin/bash
set -e

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🚀 Himawari Bot — Render Startup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  🎵 Using external Lavalink nodes (no local Java needed)"
echo ""

# ── Step 1: Deploy slash commands ──
echo "  📦 Deploying slash commands..."
# Run in background with timeout to avoid blocking the bot from starting
timeout 30 node deploy-commands.js &
sleep 2

# ── Step 3: Start the bot ──
echo ""
echo "  🤖 Starting Himawari bot..."
echo ""
exec node index.js
