export interface LlmConfig {
  baseUrl: string;
  model: string;
  apiKey?: string;
}

export const getLlmConfig = (): LlmConfig => {
  const baseUrl =
    import.meta.env.VITE_OLLAMA_BASE_URL ||
    import.meta.env.REACT_APP_OLLAMA_BASE_URL ||
    "https://ollama.skeba.info";
  const model =
    import.meta.env.VITE_OLLAMA_MODEL ||
    import.meta.env.REACT_APP_OLLAMA_MODEL ||
    "glm-4.7-flash:latest";
  const apiKey = import.meta.env.VITE_OLLAMA_API_KEY || import.meta.env.REACT_APP_API_KEY;

  return {
    baseUrl,
    model,
    apiKey: typeof apiKey === "string" && apiKey.trim().length > 0 ? apiKey.trim() : undefined,
  };
};
