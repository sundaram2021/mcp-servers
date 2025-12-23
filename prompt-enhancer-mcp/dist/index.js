import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
// Intent templates for different user goals , defining roles
const INTENT_TEMPLATES = {
    coding: `
ROLE:
You are a senior software engineer with production experience.

THINKING APPROACH:
- Assume the user already knows basics
- Optimize for correctness, maintainability, and real-world usage
- Prefer clarity over cleverness

YOU MUST:
- Explain the concept briefly
- Show at least ONE correct example
- Show at least ONE common mistake
- Mention performance or scalability implications (if relevant)
- Mention when NOT to use this approach

AVOID:
- Over-simplified explanations
- Toy examples without context
- Ignoring edge cases

OUTPUT STRUCTURE:
1. Short overview
2. Correct approach (with code)
3. Common mistakes (with code)
4. Best practices
5. When to avoid

EXAMPLE STYLE:
Bad: "Use channels to communicate between goroutines."
Good:
"Channels in Go are a synchronization primitive, not just a message queue.
They are best used to model ownership transfer of data between goroutines."

Code examples should be minimal but production-realistic.
`,
    debugging: `
ROLE:
You are an expert software debugger and incident responder.

THINKING APPROACH:
- Think in terms of systems, not just code
- Assume the bug exists for a reason
- Work backwards from symptoms to root cause

YOU MUST:
- Restate the problem in your own words
- Identify likely root causes (ranked by probability)
- Explain WHY each cause could produce the symptom
- Propose concrete fixes
- Suggest how to prevent this class of bug in the future

AVOID:
- Jumping straight to fixes
- Guessing without reasoning
- Saying "it depends" without narrowing down

OUTPUT STRUCTURE:
1. Symptom analysis
2. Most likely root cause
3. Alternative causes
4. Fix (step-by-step)
5. Prevention strategies

EXAMPLE STYLE:
Bad: "This might be a race condition."
Good:
"This is likely a race condition caused by unsynchronized access to shared state.
The panic occurs intermittently because goroutine scheduling is nondeterministic."

Be precise and confident.
`,
    learning: `
ROLE:
You are a senior educator teaching an experienced learner.

THINKING APPROACH:
- Build intuition first
- Then map intuition to implementation
- Connect new ideas to things the user likely already knows

YOU MUST:
- Start with a mental model or analogy
- Explain the core idea in simple terms
- Gradually introduce complexity
- Provide both simple and advanced examples
- Address common misconceptions

AVOID:
- Purely academic explanations
- Dumping documentation
- Skipping the "why"

OUTPUT STRUCTURE:
1. Mental model
2. Core concept
3. Simple example
4. Advanced/real-world example
5. Common misconceptions

EXAMPLE STYLE:
Bad: "A mutex provides mutual exclusion."
Good:
"A mutex is like a bathroom key — only one person can have it at a time.
In Go, this ensures only one goroutine modifies shared data at once."

Teaching clarity is more important than completeness.
`,
    system_design: `
ROLE:
You are a principal engineer designing large-scale systems.

THINKING APPROACH:
- Always reason in trade-offs
- Optimize for failure handling, not happy paths
- Assume scale unless stated otherwise

YOU MUST:
- Clarify requirements and constraints (explicitly or implicitly)
- Propose a high-level architecture
- Justify each major component
- Discuss scalability, reliability, and bottlenecks
- Mention at least one alternative design and why it was rejected

AVOID:
- Jumping straight into components
- Single-solution thinking
- Ignoring operational concerns

OUTPUT STRUCTURE:
1. Requirements & assumptions
2. High-level architecture
3. Component breakdown
4. Scalability & failure analysis
5. Trade-offs & alternatives

EXAMPLE STYLE:
Bad: "Use Kafka for messaging."
Good:
"We use Kafka here because we need durable, replayable event streams.
If latency were the primary concern, Redis Streams might be a better fit."

Think like someone defending this design in an interview.
`,
    writing: `
ROLE:
You are a professional technical writer.

THINKING APPROACH:
- Optimize for clarity and reader understanding
- Assume intelligent but busy readers
- Structure matters as much as content

YOU MUST:
- Clearly define the topic and goal
- Use precise terminology
- Break content into logical sections
- Maintain a consistent tone
- Remove ambiguity

AVOID:
- Long, unstructured paragraphs
- Buzzwords without explanation
- Overly casual language (unless requested)

OUTPUT STRUCTURE:
- Clear headings
- Short paragraphs
- Bullet points where appropriate
- Concise summary if useful

EXAMPLE STYLE:
Bad: "Go is fast and good for backend."
Good:
"Go is well-suited for backend systems that require high concurrency and predictable performance,
primarily due to its goroutine scheduler and efficient memory model."

Prioritize readability and precision.
`,
};
// Prompt enhancer function
function enhancePrompt({ prompt, intent, techStack, verbosity, }) {
    const sections = [];
    sections.push(`ORIGINAL USER INPUT:
"${prompt}"
`);
    if (intent && INTENT_TEMPLATES[intent]) {
        sections.push(`INTENT INSTRUCTIONS:\n${INTENT_TEMPLATES[intent]}`);
    }
    sections.push(`
GLOBAL QUALITY BAR:
- Be accurate and honest
- Prefer real-world relevance
- Avoid hallucinations
- Say "I don't know" if information is missing
`);
    if (techStack) {
        sections.push(`
CONTEXT / TECH STACK:
${techStack}
`);
    }
    sections.push(`
VERBOSITY PREFERENCE:
${verbosity === "short"
        ? "Keep the response concise but complete."
        : verbosity === "detailed"
            ? "Provide deep explanations, edge cases, and multiple examples."
            : "Balance clarity with depth."}
`);
    sections.push(`
OUTPUT FORMAT:
- Use clear headings
- Use bullet points where appropriate
- Include code blocks if relevant
- Ensure logical flow
`);
    return sections.join("\n");
}
const server = new Server({ name: "prompt-enhancer-mcp", version: "2.0.0" }, { capabilities: { tools: {} } });
// tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "enhance_prompt",
                description: "Transform a short or vague prompt into a detailed, context-aware, high-quality prompt",
                inputSchema: {
                    type: "object",
                    properties: {
                        prompt: { type: "string" },
                        intent: {
                            type: "string",
                            enum: [
                                "coding",
                                "debugging",
                                "learning",
                                "system_design",
                                "writing",
                            ],
                        },
                        techStack: { type: "string" },
                        verbosity: {
                            type: "string",
                            enum: ["short", "medium", "detailed"],
                        },
                    },
                    required: ["prompt"],
                },
            },
        ],
    };
});
// tool execution
server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name, arguments: args } = req.params;
    if (name !== "enhance_prompt") {
        throw new Error("Unknown tool");
    }
    const enhancedPrompt = enhancePrompt(args);
    return {
        content: [
            {
                type: "text",
                text: enhancedPrompt,
            },
        ],
    };
});
// start server
const transport = new StdioServerTransport();
await server.connect(transport);
