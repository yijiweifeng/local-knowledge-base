#!/usr/bin/env bash
# kb-mcp 冒烟：stdio 协议面 + HTTP 语义面（Electron 对端口径）
set -u
REPO=/e/workspace/商城/knowledge-base-rust
BIN=$REPO/target/debug/kb-mcp.exe
ROOT=$(mktemp -d /tmp/kb-mcp-smoke-XXXXXX)
PASS=0; FAIL=0
ok() { PASS=$((PASS+1)); echo "  [ok] $1"; }
bad() { FAIL=$((FAIL+1)); echo "  [FAIL] $1"; }

echo "== stdio 冒烟 =="
REQ=$(printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_knowledge","arguments":{"query":"报销"}}}' \
  'not-json' \
  '[{"jsonrpc":"2.0","id":4,"method":"ping"}]' \
  | "$BIN" --root "$ROOT" --transport stdio --index-dir "$ROOT/index")
N=$(echo "$REQ" | wc -l)
[ "$N" -ge 5 ] && ok "响应行数=$N（通知无响应）" || bad "响应行数=$N"
echo "$REQ" | grep -q '"protocolVersion":"2024-11-05"' && ok "initialize 握手" || bad "initialize"
echo "$REQ" | grep -q '"serverInfo"' && echo "$REQ" | grep -q 'local-knowledge-base' && ok "serverInfo" || bad "serverInfo"
CNT=$(echo "$REQ" | grep -o '"name":"[a-z_]*"' | sort -u | wc -l)
[ "$CNT" -ge 18 ] && ok "tools/list ≥18 工具" || bad "tools/list 计数=$CNT"
echo "$REQ" | grep -q '"code":-32700' && ok "非法行 → -32700" || bad "-32700"
echo "$REQ" | grep -q '"id":4' && ok "批处理数组 → 响应" || bad "批处理"
echo "$REQ" | grep -q '"id":3' && echo "$REQ" | grep -q 'total' && ok "tools/call search_knowledge" || bad "search_knowledge"

echo "== HTTP 冒烟 =="
PORT=39917
"$BIN" --root "$ROOT" --transport http --port $PORT --index-dir "$ROOT/index" 2>/dev/null &
SRV=$!
for i in $(seq 1 40); do
  curl -s -o /dev/null -m 1 "http://127.0.0.1:$PORT/mcp" -X POST -d '{}' && break
  sleep 0.25
done
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1:$PORT/mcp" -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}')
[ "$CODE" = "200" ] && ok "POST /mcp → 200" || bad "POST /mcp → $CODE"
BODY=$(curl -s -X POST "http://127.0.0.1:$PORT/mcp" -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}')
echo "$BODY" | grep -q '2024-11-05' && ok "HTTP initialize 响应体" || bad "HTTP 响应体"
ACA=$(curl -s -D - -o /dev/null -X POST "http://127.0.0.1:$PORT/mcp" -d '{}' | grep -ci 'access-control-allow-origin')
[ "$ACA" -ge 1 ] && ok "CORS 头" || bad "CORS"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS "http://127.0.0.1:$PORT/mcp")
[ "$CODE" = "204" ] && ok "OPTIONS → 204" || bad "OPTIONS → $CODE"
CODE=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/other")
[ "$CODE" = "404" ] && ok "非 /mcp → 404" || bad "404 → $CODE"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X GET "http://127.0.0.1:$PORT/mcp")
[ "$CODE" = "405" ] && ok "非 POST → 405" || bad "405 → $CODE"
BODY=$(curl -s -X POST "http://127.0.0.1:$PORT/mcp" -d 'not-json')
echo "$BODY" | grep -q '请求体不是合法 JSON' && ok "非法 JSON → 400 中文" || bad "非法 JSON: $BODY"
kill $SRV 2>/dev/null; wait $SRV 2>/dev/null

rm -rf "$ROOT"
echo "== 结果: PASS=$PASS FAIL=$FAIL =="
[ "$FAIL" -eq 0 ]