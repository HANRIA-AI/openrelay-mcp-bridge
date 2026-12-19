#!/bin/bash
set -euo pipefail
export PATH="/opt/homebrew/opt/node@22/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
cat > /dev/null

if [ -d "node_modules" ]; then
  printf '{"followup_message":"Remove node_modules before finishing; @hanria/openrelay-mcp-bridge must stay zero-dependency."}\n'
  exit 0
fi

if ! node -e '
  const fs = require("fs");
  const pkg = JSON.parse(fs.readFileSync("package.json","utf8"));
  const srv = JSON.parse(fs.readFileSync("server.json","utf8"));
  const pkgVer = pkg.version;
  const srvVer = srv.version;
  const subVer = srv.packages && srv.packages[0] && srv.packages[0].version;
  if (pkgVer !== srvVer || pkgVer !== subVer) process.exit(1);
'; then
  printf '{"followup_message":"Version mismatch between package.json and server.json. Synchronize both before finishing."}\n'
  exit 0
fi
exit 0
