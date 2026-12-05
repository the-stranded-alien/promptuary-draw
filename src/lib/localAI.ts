type PromptOptions = {
  expectedInputs: { type: "text"; languages: string[] }[];
  expectedOutputs: { type: "text"; languages: string[] }[];
};

type PromptSession = {
  prompt: (input: string) => Promise<string>;
  destroy: () => void;
};

type BrowserLanguageModel = {
  availability: (options: PromptOptions) => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create: (options: PromptOptions) => Promise<PromptSession>;
};

const OPTIONS: PromptOptions = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

function getLanguageModel(): BrowserLanguageModel | undefined {
  return (window as Window & { LanguageModel?: BrowserLanguageModel }).LanguageModel;
}

export async function localAIAvailability(): Promise<string> {
  const model = getLanguageModel();
  if (!model) return "This browser does not expose an on-device language model.";
  const status = await model.availability(OPTIONS);
  if (status === "unavailable") return "The on-device model is unavailable on this device.";
  if (status === "downloading") return "The browser is downloading its local model. Try again shortly.";
  if (status === "downloadable") return "The browser can download its local model after you choose Generate.";
  return "On-device AI is ready. The diagram prompt stays in this browser.";
}

export async function generateMermaidLocally(request: string): Promise<string> {
  const model = getLanguageModel();
  if (!model) throw new Error("On-device AI is not available in this browser.");
  const status = await model.availability(OPTIONS);
  if (status === "unavailable") throw new Error("The on-device model is unavailable on this device.");
  if (status === "downloading") throw new Error("The browser model is still downloading. Try again shortly.");
  const session = await model.create(OPTIONS);
  try {
    const raw = await session.prompt([
      "Create a clear Mermaid flowchart for an engineering architecture diagram.",
      "Output only valid Mermaid source beginning with flowchart LR. Do not use markdown fences or commentary.",
      "Use short node identifiers, quoted readable labels, and simple arrows. Do not claim the diagram is production-ready.",
      `User request: ${request.slice(0, 4000)}`,
    ].join("\n\n"));
    return raw.replace(/^\s*```(?:mermaid)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  } finally {
    session.destroy();
  }
}
