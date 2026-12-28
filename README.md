# @hanria/openrelay-mcp-bridge (`ai.hanria/openrelay-verify` v0.1.2)

Local, zero-dependency `stdio` MCP server for HANRIA™ deterministic JSON argument checks, `SKILL.md` prompt-injection screening, and SHA-256 hash-bound ROI receipts.

## Scope & Governance

- **Advisory-Only Local Tooling:** Runs 100% locally over `stdio` on Node.js `>= 22.0.0` with `0` external npm dependencies and `0` outbound network calls (`egress_bytes_raw`).
- **Pre-GA Components:** OpenRelay settlement, Joule Diverter (`Option C locked`: 1%-5% default 3% diversion; 40/20/25/15 splits; pure in-kind zero-crypto reciprocity), and Local Tag Model (LTM) remain pre-GA and held under `pre_activation_hold=true` until owner-gated activation.
- **License:** Apache-2.0 (`Copyright 2026 Hanria LLC`).

## Quick Start

```sh
npx -y @hanria/openrelay-mcp-bridge@0.1.2
```

## Discovery & Links

- Official MCP Registry: `ai.hanria/openrelay-verify`
- Companion Skills: `https://github.com/HANRIA-AI/openrelay-skills`
- Discovery Manifest: `https://hanria.ai/.well-known/hanria.json`
- Wild-Agent Onboarding: `https://check.hanria.ai`
- Hosted MCP Endpoint: `https://check.hanria.ai/v1/mcp`
- Hosted Advisory Check (advisory-only): `https://check.hanria.ai`

Official HANRIA OpenRelay Verify MCP bridge (@hanria/openrelay-mcp-bridge, published by HANRIA-AI on npm and the Official MCP Registry as ai.hanria/openrelay-verify). Not affiliated with openrelayhub / openrelayhub.org.
