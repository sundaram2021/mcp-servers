import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { execa } from "execa";

// run docker
async function runDocker(args: string[]) {
  const { stdout } = await execa("docker", args);
  return stdout;
}

// pasrse docker json lines, formatted output
function parseDockerJsonLines(output: string) {
  return output
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

const server = new Server(
  { name: "docker-control-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// tool definitions
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_containers",
        description: "List all Docker containers",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "start_container",
        description: "Start a Docker container",
        inputSchema: {
          type: "object",
          properties: {
            container: { type: "string" },
          },
          required: ["container"],
        },
      },
      {
        name: "stop_container",
        description: "Stop a Docker container",
        inputSchema: {
          type: "object",
          properties: {
            container: { type: "string" },
          },
          required: ["container"],
        },
      },
      {
        name: "restart_container",
        description: "Restart a Docker container",
        inputSchema: {
          type: "object",
          properties: {
            container: { type: "string" },
          },
          required: ["container"],
        },
      },
      {
        name: "container_logs",
        description: "Fetch logs from a Docker container",
        inputSchema: {
          type: "object",
          properties: {
            container: { type: "string" },
            lines: { type: "number", default: 100 },
          },
          required: ["container"],
        },
      },
      {
        name: "list_images",
        description: "List Docker images",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "inspect_container",
        description: "Inspect a Docker container",
        inputSchema: {
          type: "object",
          properties: {
            container: { type: "string" },
          },
          required: ["container"],
        },
      },
    ],
  };
});

// tool execution handler
server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;

  switch (name) {
    case "list_containers": {
      const out = await runDocker(["ps", "-a", "--format", "{{json .}}"]);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(parseDockerJsonLines(out), null, 2),
          },
        ],
      };
    }

    case "start_container": {
      await runDocker(["start", (args as any).container]);
      return ok(`Container ${(args as any).container} started`);
    }

    case "stop_container": {
      await runDocker(["stop", (args as any).container]);
      return ok(`Container ${(args as any).container} stopped`);
    }

    case "restart_container": {
      await runDocker(["restart", (args as any).container]);
      return ok(`Container ${(args as any).container} restarted`);
    }

    case "container_logs": {
      const lines = (args as any).lines ?? 100;
      const logs = await runDocker([
        "logs",
        "--tail",
        String(lines),
        (args as any).container,
      ]);
      return text(logs || "No logs available");
    }

    case "list_images": {
      const out = await runDocker(["images", "--format", "{{json .}}"]);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(parseDockerJsonLines(out), null, 2),
          },
        ],
      };
    }

    case "inspect_container": {
      const out = await runDocker(["inspect", (args as any).container]);
      return text(out);
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Helpers
function ok(message: string) {
  return {
    content: [{ type: "text", text: `${message}` }],
  };
}

function text(message: string) {
  return {
    content: [{ type: "text", text: message }],
  };
}

// start server
const transport = new StdioServerTransport();
await server.connect(transport);
