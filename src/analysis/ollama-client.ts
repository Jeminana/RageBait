export type ChatMessage = { role: "system" | "user"; content: string };
export type ChatSettings = {
  temperature: number;
  think: boolean;
  timeoutMs: number;
  signal?: AbortSignal;
  seed?: number;
  numCtx?: number;
  numPredict?: number;
  schema?: object;
};

function loopback(path: string, origin: string, model: string) {
  const endpoint = new URL(path, origin);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname) ||
      !["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password || !model.trim()) {
    throw new Error("Configure a model and a loopback URL.");
  }
  return endpoint;
}

async function jsonChat(endpoint: URL, body: unknown, settings: ChatSettings, request: typeof fetch, apiKey?: string) {
  const timeout = AbortSignal.timeout(settings.timeoutMs);
  const response = await request(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", ...(apiKey && { authorization: `Bearer ${apiKey}` }) },
    redirect: "error",
    signal: settings.signal ? AbortSignal.any([timeout, settings.signal]) : timeout,
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Local model returned HTTP ${response.status}.`);
  return response.json();
}

function parseChat(content: unknown): unknown {
  if (typeof content !== "string") return null;
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

export type LocalChat = (messages: readonly ChatMessage[], settings: ChatSettings) => Promise<unknown>;

export function createOllamaClient(model: string, origin = "http://127.0.0.1:11434", request = fetch): LocalChat {
  const endpoint = loopback("/api/chat", origin, model);
  return async (messages, settings) => {
    const envelope = await jsonChat(endpoint, {
        model, stream: false, think: settings.think, format: settings.schema ?? "json",
        options: {
          temperature: settings.temperature, seed: settings.seed,
          num_ctx: settings.numCtx, num_predict: settings.numPredict,
        },
        messages,
    }, settings, request);
    return parseChat(envelope?.message?.content);
  };
}

export function createLlamaClient(model: string, origin: string, request = fetch, apiKey?: string): LocalChat {
  const endpoint = loopback("/v1/chat/completions", origin, model);
  return async (messages, settings) => {
    const envelope = await jsonChat(endpoint, {
      model, messages, stream: false, temperature: settings.temperature, seed: settings.seed,
      max_tokens: settings.numPredict, response_format: settings.schema
        ? { type: "json_schema", json_schema: { name: "ragebait_turn", strict: true, schema: settings.schema } }
        : { type: "json_object" },
      chat_template_kwargs: { enable_thinking: settings.think },
      reasoning_effort: settings.think ? undefined : "none",
    }, settings, request, apiKey);
    return parseChat(envelope?.choices?.[0]?.message?.content);
  };
}
