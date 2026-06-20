import env from '../../env';

export type AiProvider = 'openrouter' | 'openai' | 'ollama' | 'perplexity' | 'anthropic';

export type AiMessageRole = 'system' | 'user' | 'assistant';

export type AiGatewayMessage = {
  role: AiMessageRole;
  content: string;
};

export type AiGatewayRequest = {
  provider?: AiProvider;
  model?: string;
  messages: AiGatewayMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
};

export type AiGatewayUsage = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export type AiGatewayResponse = {
  provider: AiProvider;
  model: string;
  content: string;
  usage?: AiGatewayUsage;
};

export type AiGatewayConfig = {
  enabled: boolean;
  defaultProvider?: AiProvider;
  defaultModel?: string;
  timeoutMs: number;
  providers: {
    openrouter: {
      apiKey?: string;
      baseUrl: string;
      siteUrl?: string;
      appName?: string;
    };
    openai: {
      apiKey?: string;
      baseUrl: string;
    };
    ollama: {
      baseUrl: string;
    };
    perplexity: {
      apiKey?: string;
      baseUrl: string;
    };
    anthropic: {
      apiKey?: string;
      baseUrl: string;
    };
  };
};

export class AiGatewayError extends Error {
  constructor(
    message: string,
    public readonly code: 'AI_DISABLED' | 'AI_PROVIDER_NOT_CONFIGURED' | 'AI_PROVIDER_HTTP_ERROR' | 'AI_PROVIDER_BAD_RESPONSE',
    public readonly provider?: AiProvider,
    public readonly status?: number
  ) {
    super(message);
    this.name = 'AiGatewayError';
  }
}

export const createAiGatewayConfigFromEnv = (): AiGatewayConfig => ({
  enabled: env.AI_FEATURES_ENABLED === 'true',
  defaultProvider: env.AI_DEFAULT_PROVIDER,
  defaultModel: env.AI_DEFAULT_MODEL,
  timeoutMs: env.AI_REQUEST_TIMEOUT_MS,
  providers: {
    openrouter: {
      apiKey: env.OPENROUTER_API_KEY,
      baseUrl: env.OPENROUTER_BASE_URL,
      siteUrl: env.OPENROUTER_SITE_URL,
      appName: env.OPENROUTER_APP_NAME
    },
    openai: {
      apiKey: env.OPENAI_API_KEY,
      baseUrl: env.OPENAI_BASE_URL
    },
    ollama: {
      baseUrl: env.OLLAMA_BASE_URL
    },
    perplexity: {
      apiKey: env.PERPLEXITY_API_KEY,
      baseUrl: env.PERPLEXITY_BASE_URL
    },
    anthropic: {
      apiKey: env.ANTHROPIC_API_KEY,
      baseUrl: env.ANTHROPIC_BASE_URL
    }
  }
});

export const runAiCompletion = async (
  request: AiGatewayRequest,
  config: AiGatewayConfig = createAiGatewayConfigFromEnv(),
  fetcher: typeof fetch = fetch
): Promise<AiGatewayResponse> => {
  if (!config.enabled) {
    throw new AiGatewayError('AI features are disabled.', 'AI_DISABLED');
  }

  const provider = request.provider ?? config.defaultProvider;
  const model = request.model ?? config.defaultModel;

  if (!provider || !model) {
    throw new AiGatewayError('AI provider and model must be configured before running inference.', 'AI_PROVIDER_NOT_CONFIGURED');
  }

  const timeoutMs = request.timeoutMs ?? config.timeoutMs;

  if (provider === 'anthropic') {
    return runAnthropicCompletion(provider, model, request, config, timeoutMs, fetcher);
  }

  if (provider === 'ollama') {
    return runOllamaCompletion(provider, model, request, config, timeoutMs, fetcher);
  }

  return runOpenAiCompatibleCompletion(provider, model, request, config, timeoutMs, fetcher);
};

const runOpenAiCompatibleCompletion = async (
  provider: Extract<AiProvider, 'openrouter' | 'openai' | 'perplexity'>,
  model: string,
  request: AiGatewayRequest,
  config: AiGatewayConfig,
  timeoutMs: number,
  fetcher: typeof fetch
): Promise<AiGatewayResponse> => {
  const providerConfig = config.providers[provider];

  if (!providerConfig.apiKey) {
    throw new AiGatewayError(`${provider} requires an API key.`, 'AI_PROVIDER_NOT_CONFIGURED', provider);
  }

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    authorization: `Bearer ${providerConfig.apiKey}`
  };

  if (provider === 'openrouter') {
    const openRouterConfig = config.providers.openrouter;
    if (openRouterConfig.siteUrl) {
      headers['HTTP-Referer'] = openRouterConfig.siteUrl;
    }
    if (openRouterConfig.appName) {
      headers['X-Title'] = openRouterConfig.appName;
    }
  }

  const response = await fetchWithTimeout(
    fetcher,
    `${trimTrailingSlash(providerConfig.baseUrl)}/chat/completions`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: request.messages,
        temperature: request.temperature ?? 0.2,
        max_tokens: request.maxTokens ?? 800
      })
    },
    timeoutMs
  );

  const json = await readProviderJson(response, provider);
  const content = getFirstString(json, ['choices', 0, 'message', 'content']);

  if (!content) {
    throw new AiGatewayError(`${provider} returned no assistant content.`, 'AI_PROVIDER_BAD_RESPONSE', provider, response.status);
  }

  return {
    provider,
    model: getFirstString(json, ['model']) ?? model,
    content,
    usage: {
      inputTokens: getFirstNumber(json, ['usage', 'prompt_tokens']),
      outputTokens: getFirstNumber(json, ['usage', 'completion_tokens']),
      totalTokens: getFirstNumber(json, ['usage', 'total_tokens'])
    }
  };
};

const runOllamaCompletion = async (
  provider: Extract<AiProvider, 'ollama'>,
  model: string,
  request: AiGatewayRequest,
  config: AiGatewayConfig,
  timeoutMs: number,
  fetcher: typeof fetch
): Promise<AiGatewayResponse> => {
  const response = await fetchWithTimeout(
    fetcher,
    `${trimTrailingSlash(config.providers.ollama.baseUrl)}/api/chat`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: request.messages,
        stream: false,
        options: {
          temperature: request.temperature ?? 0.2,
          num_predict: request.maxTokens ?? 800
        }
      })
    },
    timeoutMs
  );

  const json = await readProviderJson(response, provider);
  const content = getFirstString(json, ['message', 'content']);

  if (!content) {
    throw new AiGatewayError('Ollama returned no assistant content.', 'AI_PROVIDER_BAD_RESPONSE', provider, response.status);
  }

  return {
    provider,
    model: getFirstString(json, ['model']) ?? model,
    content
  };
};

const runAnthropicCompletion = async (
  provider: Extract<AiProvider, 'anthropic'>,
  model: string,
  request: AiGatewayRequest,
  config: AiGatewayConfig,
  timeoutMs: number,
  fetcher: typeof fetch
): Promise<AiGatewayResponse> => {
  const providerConfig = config.providers.anthropic;

  if (!providerConfig.apiKey) {
    throw new AiGatewayError('Anthropic requires an API key.', 'AI_PROVIDER_NOT_CONFIGURED', provider);
  }

  const systemMessages = request.messages.filter((message) => message.role === 'system').map((message) => message.content);
  const messages = request.messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({ role: message.role, content: message.content }));

  const response = await fetchWithTimeout(
    fetcher,
    `${trimTrailingSlash(providerConfig.baseUrl)}/v1/messages`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': providerConfig.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        system: systemMessages.join('\n\n'),
        messages,
        temperature: request.temperature ?? 0.2,
        max_tokens: request.maxTokens ?? 800
      })
    },
    timeoutMs
  );

  const json = await readProviderJson(response, provider);
  const content = readAnthropicText(json);

  if (!content) {
    throw new AiGatewayError('Anthropic returned no assistant content.', 'AI_PROVIDER_BAD_RESPONSE', provider, response.status);
  }

  return {
    provider,
    model: getFirstString(json, ['model']) ?? model,
    content,
    usage: {
      inputTokens: getFirstNumber(json, ['usage', 'input_tokens']),
      outputTokens: getFirstNumber(json, ['usage', 'output_tokens'])
    }
  };
};

const fetchWithTimeout = async (
  fetcher: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetcher(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};

const readProviderJson = async (response: Response, provider: AiProvider): Promise<unknown> => {
  const json = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    throw new AiGatewayError(
      `${provider} request failed with status ${response.status}.`,
      'AI_PROVIDER_HTTP_ERROR',
      provider,
      response.status
    );
  }

  if (!json || typeof json !== 'object') {
    throw new AiGatewayError(`${provider} returned a non-JSON response.`, 'AI_PROVIDER_BAD_RESPONSE', provider, response.status);
  }

  return json;
};

const readAnthropicText = (value: unknown): string | undefined => {
  const content = getAtPath(value, ['content']);
  if (!Array.isArray(content)) {
    return undefined;
  }

  return content
    .map((item) => {
      if (item && typeof item === 'object' && 'type' in item && 'text' in item) {
        const typedItem = item as { type: unknown; text: unknown };
        return typedItem.type === 'text' && typeof typedItem.text === 'string' ? typedItem.text : undefined;
      }
      return undefined;
    })
    .filter(Boolean)
    .join('\n');
};

const getFirstString = (value: unknown, path: Array<string | number>): string | undefined => {
  const resolved = getAtPath(value, path);
  return typeof resolved === 'string' ? resolved : undefined;
};

const getFirstNumber = (value: unknown, path: Array<string | number>): number | undefined => {
  const resolved = getAtPath(value, path);
  return typeof resolved === 'number' ? resolved : undefined;
};

const getAtPath = (value: unknown, path: Array<string | number>): unknown =>
  path.reduce<unknown>((current, key) => {
    if (Array.isArray(current) && typeof key === 'number') {
      return current[key];
    }

    if (current && typeof current === 'object' && typeof key === 'string' && key in current) {
      return (current as Record<string, unknown>)[key];
    }

    return undefined;
  }, value);

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');
