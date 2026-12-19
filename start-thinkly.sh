#!/usr/bin/env bash
# Thinkly one-click setup and start for Mac and Linux.
# First time only: chmod +x start-thinkly.sh   then run: ./start-thinkly.sh

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js install nahi hai."
  echo "Pehle https://nodejs.org se LTS version install karein, phir ye script dobara chalayen."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Packages install ho rahe hain... (pehli baar mein kuch minute lag sakte hain)"
  npm install || exit 1
fi

echo "App build ho rahi hai..."
npm run build || exit 1

if [ -z "$ANTHROPIC_API_KEY" ]; then
  read -r -p "Anthropic API key paste karein (phir Enter): " ANTHROPIC_API_KEY
  export ANTHROPIC_API_KEY
fi

echo
echo "Computer ka IP address (phone par isi se kholein, port 8787):"
if command -v ipconfig >/dev/null 2>&1; then
  ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null
else
  hostname -I 2>/dev/null | awk '{print $1}'
fi
echo
echo "Thinkly chal raha hai. Band karne ke liye Ctrl+C dabayen."
echo
npm run server
