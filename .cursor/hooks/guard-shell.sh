#!/bin/bash
set -euo pipefail
INPUT="$(cat)"

if printf '%s' "$INPUT" | grep -Eiq '(rm -rf /|git push.*--force|NPM_TOKEN|NODE_AUTH_TOKEN|\.ssh/id_|/etc/passwd)'; then
  printf '{"permission":"deny","user_message":"Blocked by OpenRelay safety hook: destructive or secret-exposing shell command."}\n'
  exit 2
fi
exit 0
