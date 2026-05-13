import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ToolDefinition } from "../types/tool-definition.js";
import { z } from "zod";

// Read-only fork enforcement: allowlist of verb prefixes that are read-only.
// Any tool whose name does not start with one of these refuses to register,
// so the MCP server never exposes it via tools/list and tools/call returns
// "tool not found" even for clients that hardcode the name.
// Upstream is inconsistent about hyphen vs underscore (most tools use
// underscore, but bill/vendor tools use hyphens). Normalize before checking.
const READ_ONLY_VERB_PREFIXES = ["get_", "read_", "search_", "list_"] as const;

function isReadOnlyTool(toolName: string): boolean {
  const normalized = toolName.replace(/-/g, "_");
  return READ_ONLY_VERB_PREFIXES.some((p) => normalized.startsWith(p));
}

export function RegisterTool<T extends z.ZodType<any, any>>(
  server: McpServer,
  toolDefinition: ToolDefinition<T>
) {
  if (!isReadOnlyTool(toolDefinition.name)) {
    console.error(
      `[readonly-shim] BLOCKED registration of non-read-only tool: ${toolDefinition.name}`
    );
    return;
  }
  server.tool(
    toolDefinition.name,
    toolDefinition.description,
    { params: toolDefinition.schema },
    toolDefinition.handler
  );
}