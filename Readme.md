# MCP Servers

A collection of minimal Model Context Protocol (MCP) servers to augment your developer workflow.

## Included Servers

- **docker-control-mcp**: Manage Docker containers and images from MCP clients (list, start/stop, logs).
- **memory-mcp**: Store and recall project-scoped notes and snippets via MCP.
- **project-bootstrap-mcp**: Scaffold new projects (Next.js, Vite, Go) with ready-to-run structure.
- **prompt-enhancer-mcp**: Expand short prompts into detailed, context-aware prompts (coding, debugging, writing).

## Usage

Each server is a Node.js/TypeScript MCP service with `package.json`, `tsconfig.json`, and `src/index.ts`. Configure your MCP-enabled client to load a server from its folder; consult your client’s documentation for setup details.

## Contributing

- Fork the repo and create a feature branch.
- Keep changes small, focused, and well-described.
- Run basic checks and open a pull request.

## Add Your Own MCP Server (via PR)

- Create a new folder: `your-server-name/` containing:
	- `package.json`, `tsconfig.json`, `src/index.ts`
- Follow the existing folders’ structure and naming.
- Add a one-line summary in this README under “Included Servers”.
- Submit a pull request with a brief description and usage notes.

