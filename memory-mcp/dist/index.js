import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
/**
 * In-memory storage
 * project -> list of notes
 */
const memoryStore = new Map();
const server = new Server({
    name: "memory-mcp",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "add_memory",
                description: "Add a memory note for a project",
                inputSchema: {
                    type: "object",
                    properties: {
                        project: { type: "string" },
                        note: { type: "string" },
                    },
                    required: ["project", "note"],
                },
            },
            {
                name: "get_memory",
                description: "Get all memory notes for a project",
                inputSchema: {
                    type: "object",
                    properties: {
                        project: { type: "string" },
                    },
                    required: ["project"],
                },
            },
            {
                name: "list_projects",
                description: "List all projects with stored memory",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "clear_memory",
                description: "Clear all memory notes for a project",
                inputSchema: {
                    type: "object",
                    properties: {
                        project: { type: "string" },
                    },
                    required: ["project"],
                },
            }
        ],
    };
});
// tool execution logic
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    switch (name) {
        case "add_memory": {
            const { project, note } = args;
            const existing = memoryStore.get(project) ?? [];
            existing.push(note);
            memoryStore.set(project, existing);
            return {
                content: [
                    {
                        type: "text",
                        text: `Memory added for project "${project}".`,
                    },
                ],
            };
        }
        case "get_memory": {
            const { project } = args;
            const notes = memoryStore.get(project) ?? [];
            return {
                content: [
                    {
                        type: "text",
                        text: notes.length === 0
                            ? `No memory found for project "${project}".`
                            : notes.map((n, i) => `${i + 1}. ${n}`).join("\n"),
                    },
                ],
            };
        }
        case "list_projects": {
            const projects = [...memoryStore.keys()];
            return {
                content: [
                    {
                        type: "text",
                        text: projects.length === 0
                            ? "No projects stored yet."
                            : projects.join("\n"),
                    },
                ],
            };
        }
        case "clear_memory": {
            const { project } = args;
            memoryStore.delete(project);
            return {
                content: [
                    {
                        type: "text",
                        text: `Memory cleared for project "${project}".`,
                    },
                ],
            };
        }
        default:
            throw new Error(`Unknown tool: ${name}`);
    }
});
// start the server
const transport = new StdioServerTransport();
await server.connect(transport);
