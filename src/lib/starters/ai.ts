// AI and LLM application templates: RAG, agents, multi-agent, gateway and evals, fine-tuning, and
// the managed AI stack on each cloud.

import { FILL } from "@/lib/shapes/kit";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { aws, azure, build, card, gcp, gen, tech } from "./dsl";

const rag = () => build({
  nodes: [
    ["docs", 0, 0, "Documents", gen("file-text")], ["chunk", 1, 0, "Chunk and clean", card(FILL.grey)], ["embed", 2, 0, "Embedding model", tech("openai")],
    ["vdb", 3, 0, "Vector store", tech("pinecone")],
    ["user", 0, 2, "User", gen("user")], ["app", 1, 2, "Chat app", tech("next")], ["retr", 2, 2, "Retriever", tech("langchain")],
    ["llm", 3, 2, "LLM", tech("anthropic")], ["obs", 4, 2, "Traces and evals", tech("langfuse")],
  ],
  links: [["docs", "chunk"], ["chunk", "embed"], ["embed", "vdb", "vectors"], ["user", "app", "", "2"], ["app", "retr", "", "2"], ["retr", "vdb", "top-k", "v"], ["retr", "llm", "context", "2"], ["llm", "obs", "", "d"]],
  stages: [[0, 0, 4, 1, "1 · Ingest"], [0, 2, 5, 1, "2 · Answer"]],
  hint: "swap in your own sources, embedding model, vector store, and LLM.",
});

const agent = () => build({
  nodes: [
    ["user", 0, 1, "User", gen("user")], ["agent", 1, 1, "Agent loop", gen("bot")], ["llm", 1, 0, "LLM (plan and act)", tech("anthropic")],
    ["memory", 1, 2, "Memory", tech("redis")], ["router", 2, 1, "Tool calls", card(FILL.violet)],
    ["search", 3, 0, "Web search", gen("search-code")], ["db", 3, 1, "Database", tech("postgresql")], ["mcp", 3, 2, "MCP server", card(FILL.indigo)],
    ["jira", 4, 2, "Jira", tech("jira")], ["approve", 2, 2, "Human approval", gen("user-check")],
  ],
  links: [["user", "agent", "goal", "2"], ["agent", "llm", "", "2v"], ["agent", "memory", "", "2v"], ["agent", "router"], ["router", "search"], ["router", "db"], ["router", "mcp"], ["mcp", "jira"], ["router", "approve", "risky actions", "dv"]],
  zones: [[3, 0, 2, 3, "Tools"]],
  hint: "list the tools your agent may call, and which actions need a person to approve.",
});

const multiAgent = () => build({
  nodes: [
    ["user", 0, 1, "User", gen("user")], ["orch", 1, 1, "Orchestrator", gen("bot")],
    ["research", 2, 0, "Research agent", gen("search-code")], ["writer", 2, 1, "Writer agent", gen("file-text")], ["review", 2, 2, "Reviewer agent", gen("badge-check")],
    ["web", 3, 0, "Web and docs", gen("globe")], ["state", 3, 1, "Shared state", tech("redis")], ["llm", 3, 2, "LLM gateway", tech("anthropic")],
    ["out", 4, 1, "Result", gen("send")],
  ],
  links: [["user", "orch", "goal"], ["orch", "research"], ["orch", "writer"], ["orch", "review"], ["research", "web"], ["research", "state", "notes", "a"], ["writer", "state", "draft"], ["review", "state", "approve"], ["review", "llm", "", "d"], ["state", "out"]],
  hint: "give each agent one job and a clear hand-off; replace the sample roles with yours.",
});

const gateway = () => build({
  nodes: [
    ["web", 0, 0, "Web app", gen("monitor")], ["batch", 0, 1, "Batch jobs", gen("hourglass")], ["agents", 0, 2, "Agents", gen("bot")],
    ["gw", 1, 1, "LLM gateway", gen("route")], ["guard", 2, 0, "PII filter and guardrails", gen("shield")], ["cache", 2, 2, "Semantic cache", tech("redis")],
    ["claude", 3, 0, "Anthropic", tech("anthropic")], ["openai", 3, 1, "OpenAI", tech("openai")], ["vllm", 3, 2, "Self-hosted (vLLM)", tech("vllm")],
    ["traces", 1, 3, "Traces", tech("langfuse")], ["evals", 2, 3, "Eval suite", gen("flask-conical")], ["dash", 3, 3, "Cost and latency", tech("grafana")],
  ],
  links: [["web", "gw"], ["batch", "gw"], ["agents", "gw"], ["gw", "guard", "", "d"], ["gw", "cache", "", "d"], ["gw", "claude"], ["gw", "openai"], ["gw", "vllm"], ["gw", "traces", "logs", "av"], ["traces", "evals"], ["evals", "dash"]],
  zones: [[3, 0, 1, 3, "Model providers"]],
  hint: "set routing, fallbacks, budgets, and the evals that gate a model change.",
});

const fineTune = () => build({
  nodes: [
    ["raw", 0, 0, "Raw logs", gen("scroll-text")], ["curate", 1, 0, "Label and curate", gen("clipboard-check")], ["dataset", 2, 0, "Dataset", tech("huggingface")],
    ["train", 3, 0, "GPU training (LoRA)", gen("cpu")], ["track", 3, 1, "Experiment tracking", tech("weightsbiases")], ["eval", 4, 0, "Evaluate", gen("flask-conical")],
    ["registry", 5, 0, "Model registry", tech("mlflow")], ["serve", 6, 0, "Serving", tech("vllm")], ["monitor", 6, 1, "Monitoring", tech("grafana")],
  ],
  links: [["raw", "curate"], ["curate", "dataset"], ["dataset", "train"], ["train", "track", "metrics", "dv"], ["train", "eval"], ["eval", "registry", "passes"], ["registry", "serve"], ["serve", "monitor", "", "v"]],
  stages: [[0, 0, 3, 2, "1 · Data"], [3, 0, 2, 2, "2 · Train and evaluate"], [5, 0, 2, 2, "3 · Serve"]],
  hint: "note the base model, the eval bar a new model must pass, and who approves promotion.",
});

const bedrock = () => build({
  nodes: [
    ["user", 0, 1, "User", gen("user")], ["cf", 1, 1, "CloudFront", aws("Amazon CloudFront")], ["api", 2, 1, "API Gateway", aws("Amazon API Gateway")],
    ["auth", 2, 0, "Cognito", aws("Amazon Cognito")], ["fn", 3, 1, "Lambda", aws("AWS Lambda")], ["sessions", 3, 2, "Sessions", aws("Amazon DynamoDB")],
    ["bedrock", 4, 1, "Bedrock agent", aws("Amazon Bedrock")], ["kb", 4, 0, "Knowledge base", aws("Amazon OpenSearch Service")],
    ["s3", 5, 0, "Documents", aws("Amazon Simple Storage Service")], ["guard", 4, 2, "Guardrails", gen("shield")], ["logs", 5, 2, "CloudWatch", aws("Amazon CloudWatch")],
  ],
  links: [["user", "cf"], ["cf", "api"], ["api", "auth", "auth", "dv"], ["api", "fn"], ["fn", "sessions", "", "2v"], ["fn", "bedrock", "", "2"], ["bedrock", "kb", "retrieve", "v"], ["s3", "kb", "sync"], ["bedrock", "guard", "", "v"], ["bedrock", "logs", "logs", "a"]],
  zones: [[1, 0, 5, 3, "AWS account"]],
  hint: "pick the foundation model, connect your document bucket, and set guardrail policies.",
});

const vertex = () => build({
  nodes: [
    ["user", 0, 1, "User", gen("user")], ["lb", 1, 1, "Load balancer", gcp("Cloud Load Balancing")], ["iap", 1, 0, "Identity-Aware Proxy", gcp("Identity-Aware Proxy")],
    ["run", 2, 1, "Cloud Run app", gcp("Cloud Run")], ["store", 2, 2, "Chat history", gcp("Firestore")], ["vertex", 3, 1, "Vertex AI (Gemini)", gcp("Vertex AI")],
    ["gcs", 4, 0, "Documents", gcp("Cloud Storage")], ["index", 3, 0, "Vector search", gcp("Vertex AI")], ["bq", 4, 2, "Logs and evals", gcp("BigQuery")],
  ],
  links: [["user", "lb"], ["lb", "iap", "", "dv"], ["lb", "run"], ["run", "store", "", "2v"], ["run", "vertex", "", "2"], ["vertex", "index", "ground", "v"], ["gcs", "index", "embed"], ["vertex", "bq", "logs", "a"]],
  zones: [[1, 0, 4, 3, "Google Cloud project"]],
  hint: "choose the Gemini model, point vector search at your bucket, and log prompts to BigQuery.",
});

const foundry = () => build({
  nodes: [
    ["user", 0, 1, "User", gen("user")], ["fd", 1, 1, "Front Door", azure("Front Door and CDN Profiles")], ["entra", 1, 0, "Entra ID", azure("Entra ID Protection")],
    ["app", 2, 1, "App Service", azure("App Services")], ["cosmos", 2, 2, "Chat history", azure("Azure Cosmos DB")], ["foundry", 3, 1, "AI Foundry", azure("AI Foundry")],
    ["openai", 4, 1, "Azure OpenAI", azure("Azure OpenAI")], ["search", 3, 0, "AI Search", azure("Cognitive Search")], ["blob", 4, 0, "Documents", azure("Storage Accounts")],
    ["insights", 3, 2, "App Insights", azure("Application Insights")],
  ],
  links: [["user", "fd"], ["fd", "entra", "sign in", "dv"], ["fd", "app"], ["app", "cosmos", "", "2v"], ["app", "foundry", "", "2"], ["foundry", "openai"], ["foundry", "search", "ground", "v"], ["blob", "search", "index"], ["foundry", "insights", "traces", "av"]],
  zones: [[1, 0, 4, 3, "Azure subscription"]],
  hint: "deploy your model in AI Foundry, index your documents, and set content filters.",
});

export const AI_STARTERS: DiagramStarter[] = [
  { id: "ai-rag", name: "RAG chatbot", kind: "AI", keywords: "rag retrieval augmented generation chatbot llm embeddings vector search", description: "Ingest documents into a vector store, then answer with retrieved context.", build: rag },
  { id: "ai-agent", name: "Agent with tools", kind: "AI", keywords: "agent tools function calling mcp llm memory human in the loop", description: "An agent loop with an LLM, memory, tools, an MCP server, and human approval.", build: agent },
  { id: "ai-multi-agent", name: "Multi-agent workflow", kind: "AI", keywords: "multi agent orchestrator crew researcher writer reviewer", description: "An orchestrator delegating to research, writing, and review agents.", build: multiAgent },
  { id: "ai-gateway", name: "LLM gateway and evals", kind: "AI", keywords: "llm gateway router fallback cache guardrails evals observability cost", description: "One gateway for every model, with guardrails, caching, traces, and evals.", build: gateway },
  { id: "ai-fine-tune", name: "Fine-tuning pipeline", kind: "AI", keywords: "fine tuning lora training dataset model registry mlops serving", description: "From raw logs to a served model, with tracking and an eval gate.", build: fineTune },
  { id: "ai-aws-bedrock", name: "Bedrock agent", kind: "AI", provider: "aws", keywords: "aws bedrock agent knowledge base genai rag", description: "A Bedrock agent behind API Gateway with a knowledge base and guardrails.", build: bedrock },
  { id: "ai-gcp-vertex", name: "Gemini app on Vertex AI", kind: "AI", provider: "gcp", keywords: "gcp google vertex ai gemini rag vector search", description: "A Cloud Run app grounded with Vertex AI vector search.", build: vertex },
  { id: "ai-azure-foundry", name: "AI Foundry app", kind: "AI", provider: "azure", keywords: "azure ai foundry openai ai search rag copilot", description: "An App Service app using AI Foundry, Azure OpenAI, and AI Search.", build: foundry },
];
