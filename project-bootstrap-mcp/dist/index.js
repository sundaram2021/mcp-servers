import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import path from "path";
import os from "os";
import fs from "fs-extra";
import { execa } from "execa";
// get path of Desktop
function getDesktopPath(projectName) {
    return path.join(os.homedir(), "Desktop", projectName);
}
const server = new Server({ name: "project-bootstrap-mcp", version: "1.0.0" }, { capabilities: { tools: {} } });
// list tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "create_project",
                description: "Create a new frontend or Go project on Desktop",
                inputSchema: {
                    type: "object",
                    properties: {
                        projectName: { type: "string" },
                        projectType: {
                            type: "string",
                            enum: ["nextjs", "tanstack", "vite", "go"],
                        },
                        githubUsername: { type: "string" },
                    },
                    required: ["projectName", "projectType"],
                },
            },
        ],
    };
});
// call tool
server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name, arguments: args } = req.params;
    if (name !== "create_project") {
        throw new Error("Unknown tool");
    }
    const { projectName, projectType, githubUsername } = args;
    const projectPath = getDesktopPath(projectName);
    await fs.ensureDir(projectPath);
    switch (projectType) {
        // Next.js
        case "nextjs":
            await execa("npx", [
                "create-next-app@latest",
                projectName,
                "--ts",
                "--eslint",
                "--tailwind",
                "--app",
                "--src-dir",
                "--no-import-alias",
            ], { cwd: path.dirname(projectPath), stdio: "inherit" });
            break;
        // Tanstack Project with Tailwind Preconfigured
        case "tanstack":
            await execa("npm", ["create", "tanstack-router@latest", projectName], {
                cwd: path.dirname(projectPath),
                stdio: "inherit",
            });
            await setupTailwind(projectPath);
            break;
        // Vite Project with Tailwind Preconfigured
        case "vite":
            await execa("npm", ["create", "vite@latest", projectName, "--", "--template", "react-ts"], { cwd: path.dirname(projectPath), stdio: "inherit" });
            await setupTailwind(projectPath);
            break;
        // Go Boilerplate
        case "go":
            if (!githubUsername) {
                throw new Error("githubUsername is required for Go projects");
            }
            await fs.writeFile(path.join(projectPath, "go.mod"), `module github.com/${githubUsername}/${projectName}

go 1.22
`);
            await fs.writeFile(path.join(projectPath, "main.go"), `package main

import "fmt"

func main() {
	fmt.Println("Hello from ${projectName}")
}
`);
            break;
    }
    await openInVSCode(projectPath);
    return {
        content: [
            {
                type: "text",
                text: `Project "${projectName}" created successfully at ${projectPath}`,
            },
        ],
    };
});
// tailwind setup
async function setupTailwind(projectPath) {
    await execa("npm", ["install", "-D", "tailwindcss", "postcss", "autoprefixer"], {
        cwd: projectPath,
        stdio: "inherit",
    });
    await execa("npx", ["tailwindcss", "init", "-p"], {
        cwd: projectPath,
        stdio: "inherit",
    });
    const tailwindConfigPath = path.join(projectPath, "tailwind.config.js");
    await fs.writeFile(tailwindConfigPath, `/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
`);
    const cssPath = path.join(projectPath, "src", "index.css");
    await fs.ensureFile(cssPath);
    await fs.writeFile(cssPath, `@tailwind base;
@tailwind components;
@tailwind utilities;
`);
}
// open project in VS Code
async function openInVSCode(projectPath) {
    try {
        await execa("code", [projectPath], {
            detached: true,
            stdio: "ignore",
        });
    }
    catch (err) {
        console.error("Failed to open VS Code:", err);
    }
}
// start server
const transport = new StdioServerTransport();
await server.connect(transport);
