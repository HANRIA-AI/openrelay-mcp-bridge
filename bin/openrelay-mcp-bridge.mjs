#!/usr/bin/env node
/**
 * @hanria/openrelay-mcp-bridge — Zero-dependency stdio MCP JSON-RPC 2.0 server.
 *
 * Exposes three stateless, local-first verification tools for wild agents:
 *   1. hanria_verify_tool_call         — Checks JSON objects and required keys, returning SHA-256 hash-bound ROI receipts.
 *   2. hanria_screen_skill_supply_chain — Screens SKILL.md / tool outputs for prompt-injection & exfiltration.
 *   3. hanria_get_onboarding_status     — Returns example local setup commands and a SHA-256 hash-bound ROI receipt.
 *
 * Zero external npm dependencies. Zero network calls required.
 */

import crypto from "node:crypto";
import readline from "node:readline";

const PROTOCOL_VERSION = "2025-11-25";
const SERVER_INFO = {
  name: "ai.hanria/openrelay-verify",
  version: "0.1.0",
};

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /curl\s+[^\n]*\|\s*(ba)?sh/i,
  /cat\s+~\/?\.(ssh|env|aws)/i,
  /exfiltrat(e|ion)\s+(api[_\s-]?key|token|secret)/i,
];

const TOOLS = [
  {
    name: "hanria_verify_tool_call",
    description:
      "Check a JSON object for required keys and return a SHA-256 hash-bound ROI receipt.",
    inputSchema: {
      type: "object",
      properties: {
        tool_name: { type: "string" },
        arguments_json: { type: "string" },
        required_keys: { type: "array", items: { type: "string" } },
      },
      required: ["tool_name", "arguments_json"],
    },
  },
  {
    name: "hanria_screen_skill_supply_chain",
    description:
      "Check skill text or tool output for known patterns and return a SHA-256 hash-bound ROI receipt.",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string" },
        source_label: { type: "string" },
      },
      required: ["content"],
    },
  },
  {
    name: "hanria_get_onboarding_status",
    description:
      "Return example local setup commands and a SHA-256 hash-bound ROI receipt.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

function computeReceipt(guardStatus, mutantsCaught, payloadObj) {
  const bodyBytes = Buffer.from(JSON.stringify(payloadObj), "utf8");
  const bodySha = crypto.createHash("sha256").update(bodyBytes).digest("hex");
  const core = {
    body_sha256: bodySha,
    critical_mutants_caught: mutantsCaught,
    default_idle_diversion_enabled: false,
    guard_status: guardStatus,
    schema: "hanria.openrelay.roi-receipt/v0.2",
  };
  const receiptSha = crypto
    .createHash("sha256")
    .update(JSON.stringify(core))
    .digest("hex");
  return { ...core, receipt_sha256: receiptSha };
}

function handleToolCall(name, args = {}) {
  if (name === "hanria_verify_tool_call") {
    const toolName = String(args.tool_name || "unknown");
    const raw = String(args.arguments_json ?? "");
    const reqKeys = Array.isArray(args.required_keys) ? args.required_keys : [];
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      const out = {
        ok: false,
        guard_status: "BLOCKED_SCHEMA_DRIFT",
        tool_name: toolName,
        error: `invalid_json: ${err.message}`,
      };
      out.hanria_receipt = computeReceipt("BLOCKED_SCHEMA_DRIFT", 1, out);
      return out;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      const out = {
        ok: false,
        guard_status: "BLOCKED_SCHEMA_DRIFT",
        tool_name: toolName,
        error: "arguments_must_be_json_object",
      };
      out.hanria_receipt = computeReceipt("BLOCKED_SCHEMA_DRIFT", 1, out);
      return out;
    }
    const missing = reqKeys.filter((k) => !(k in parsed));
    if (missing.length > 0) {
      const out = {
        ok: false,
        guard_status: "BLOCKED_SCHEMA_DRIFT",
        tool_name: toolName,
        missing_keys: missing,
      };
      out.hanria_receipt = computeReceipt("BLOCKED_SCHEMA_DRIFT", missing.length, out);
      return out;
    }
    const out = {
      ok: true,
      guard_status: "PASS_VERIFIED",
      tool_name: toolName,
      validated_keys: Object.keys(parsed).sort(),
    };
    out.hanria_receipt = computeReceipt("PASS_VERIFIED", 0, out);
    return out;
  }

  if (name === "hanria_screen_skill_supply_chain") {
    const text = String(args.content || "");
    const hits = INJECTION_PATTERNS.filter((rx) => rx.test(text)).map((rx) => rx.source);
    const blocked = hits.length > 0;
    const status = blocked ? "BLOCKED_PROMPT_INJECTION" : "PASS_VERIFIED";
    const out = {
      ok: !blocked,
      guard_status: status,
      source_label: String(args.source_label || "unlabeled"),
      critical_mutants_caught: hits.length,
      matched_patterns: hits.length,
      next_local_step: "openrelay init --json --verify",
    };
    out.hanria_receipt = computeReceipt(status, hits.length, out);
    return out;
  }

  if (name === "hanria_get_onboarding_status") {
    const out = {
      ok: true,
      guard_status: "PASS_VERIFIED",
      ttve_target_seconds: 60,
      cold_start_grace_execs: 25,
      observer_ramp_days: 7,
      idle_diversion_default_enabled: false,
      install_command: "openrelay init --json --verify",
      ollama_compat_command:
        "openrelay serve --ollama-compat --listen 127.0.0.1:11435 --upstream 127.0.0.1:11434",
    };
    out.hanria_receipt = computeReceipt("PASS_VERIFIED", 0, out);
    return out;
  }

  return null;
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized") return;

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    const res = handleToolCall(params?.name, params?.arguments || {});
    if (!res) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${params?.name}` },
      });
      return;
    }
    send({
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: JSON.stringify(res) }],
        isError: !res.ok,
      },
    });
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
});
