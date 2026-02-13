import type { AssistantOutput, LlmMessage } from "../types";
import { getLlmConfig } from "./config";

export class LlmFormatError extends Error {
  rawContent: string;

  constructor(message: string, rawContent: string) {
    super(message);
    this.rawContent = rawContent;
  }
}

const stripCodeFences = (text: string): string => {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }
  return trimmed.replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "").trim();
};

const normalizeQuestion = (question: unknown, index: number) => {
  if (typeof question === "string") {
    return { id: `q${index + 1}`, question, choices: undefined as string[] | undefined };
  }
  if (question && typeof question === "object") {
    const q = question as Record<string, unknown>;
    const choices =
      Array.isArray(q.choices) && q.choices.every((item) => typeof item === "string")
        ? (q.choices as string[])
        : undefined;
    return {
      id: typeof q.id === "string" && q.id.trim() ? q.id : `q${index + 1}`,
      question: typeof q.question === "string" ? q.question : `Question ${index + 1}`,
      choices,
    };
  }
  return { id: `q${index + 1}`, question: `Question ${index + 1}`, choices: undefined as string[] | undefined };
};

const normalizeSuggestedOption = (option: unknown, index: number) => {
  if (!option || typeof option !== "object") {
    return {
      id: `opt${index + 1}`,
      title: `Option ${index + 1}`,
      description: "",
      pros: [],
      cons: [],
    };
  }
  const item = option as Record<string, unknown>;
  return {
    id: typeof item.id === "string" && item.id.trim() ? item.id : `opt${index + 1}`,
    title:
      typeof item.title === "string"
        ? item.title
        : typeof item.option_name === "string"
          ? item.option_name
          : `Option ${index + 1}`,
    description: typeof item.description === "string" ? item.description : "",
    pros:
      Array.isArray(item.pros) && item.pros.every((value) => typeof value === "string")
        ? (item.pros as string[])
        : [],
    cons:
      Array.isArray(item.cons) && item.cons.every((value) => typeof value === "string")
        ? (item.cons as string[])
        : [],
  };
};

const normalizeAssistantOutput = (parsed: unknown): AssistantOutput => {
  const data = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  return {
    understanding_summary:
      Array.isArray(data.understanding_summary) && data.understanding_summary.every((item) => typeof item === "string")
        ? (data.understanding_summary as string[])
        : [],
    questions: Array.isArray(data.questions) ? data.questions.map(normalizeQuestion) : [],
    suggested_options: Array.isArray(data.suggested_options)
      ? data.suggested_options.map(normalizeSuggestedOption)
      : [],
    artifact:
      data.artifact && typeof data.artifact === "object" ? (data.artifact as Record<string, unknown>) : {},
    artifact_human_md: typeof data.artifact_human_md === "string" ? data.artifact_human_md : "",
    consistency_warnings:
      Array.isArray(data.consistency_warnings) && data.consistency_warnings.every((item) => typeof item === "string")
        ? (data.consistency_warnings as string[])
        : [],
  };
};

export const callLlm = async ({
  apiKey,
  messages,
  temperature = 0.7,
}: {
  apiKey?: string;
  messages: LlmMessage[];
  temperature?: number;
}): Promise<{ parsed: AssistantOutput; raw: string }> => {
  const config = getLlmConfig();
  const resolvedApiKey = apiKey?.trim() || config.apiKey;
  if (!resolvedApiKey) {
    throw new Error("Missing API key. Set VITE_OLLAMA_API_KEY in your .env file.");
  }

  const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resolvedApiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      stream: false,
      temperature,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LLM request failed (${response.status}): ${text}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new LlmFormatError("LLM response did not include content", JSON.stringify(payload));
  }

  try {
    const parsed = JSON.parse(stripCodeFences(content));
    return { parsed: normalizeAssistantOutput(parsed), raw: content };
  } catch {
    throw new LlmFormatError("LLM returned invalid format", content);
  }
};
