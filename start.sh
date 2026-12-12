#!/usr/bin/env bash
# Avvia il server e un tunnel pubblico. Stampa l'URL da aprire e da mettere nel QR.
# TUNNEL=cloudflare (predefinito) | TUNNEL=pinggy | TUNNEL=auto
cd "$(dirname "$0")"
PORT=${PORT:-8741}
TUNNEL=${TUNNEL:-cloudflare}
mkdir -p run logs bin
if [ -f run/server.pid ]; then kill "$(cat run/server.pid)" 2>/dev/null || true; fi
if [ -f run/tunnel.pid ]; then kill "$(cat run/tunnel.pid)" 2>/dev/null || true; fi
sleep 0.4
[ -d node_modules ] || npm install --omit=dev
PORT=$PORT setsid nohup node server.js >> logs/server.log 2>&1 < /dev/null & echo $! > run/server.pid
: > logs/tunnel.log
rm -f run/url.txt

start_cf() {
  local CF=bin/cloudflared
  if [ ! -x "$CF" ]; then
    curl -fsSL -o "$CF" https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
    chmod +x "$CF"
  fi
  setsid nohup "$CF" tunnel --no-autoupdate --protocol http2 --url "http://127.0.0.1:$PORT" >> logs/tunnel.log 2>&1 < /dev/null & echo $! > run/tunnel.pid
}

start_pinggy() {
  setsid nohup bash -c "while true; do echo \"=== \$(date) nuovo tunnel\" >> logs/tunnel.log; ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes -p 443 -R0:localhost:$PORT a.pinggy.io >> logs/tunnel.log 2>&1 < /dev/null; sleep 15; done" >/dev/null 2>&1 < /dev/null & echo $! > run/tunnel.pid
}

if [ "$TUNNEL" = pinggy ]; then start_pinggy; RE='https://[a-z0-9.-]+\.free\.pinggy\.net'
else start_cf; RE='https://[a-z0-9-]+\.trycloudflare\.com'
fi

URL=""
for i in $(seq 1 45); do
  URL=$(grep -oE "$RE" logs/tunnel.log | tail -1)
  [ -n "$URL" ] && break
  sleep 1
done
if [ -z "$URL" ] && [ "$TUNNEL" = auto ]; then
  kill "$(cat run/tunnel.pid)" 2>/dev/null || true
  start_pinggy
  RE='https://[a-z0-9.-]+\.free\.pinggy\.net'
  for i in $(seq 1 30); do URL=$(grep -oE "$RE" logs/tunnel.log | tail -1); [ -n "$URL" ] && break; sleep 1; done
fi
echo "$URL" > run/url.txt
echo "server PID $(cat run/server.pid)  tunnel PID $(cat run/tunnel.pid)"
echo "GIOCA: ${URL:-http://127.0.0.1:$PORT}/"
