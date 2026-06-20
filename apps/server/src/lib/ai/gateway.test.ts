import { describe, expect, it, vi } from 'vitest';
import { AiGatewayError, runAiCompletion } from './gateway';
import type { AiGatewayConfig, AiGatewayRequest } from './gateway';

const baseConfig: AiGatewayConfig = {
  enabled: true,
  defaultProvider: 'openrouter',
  defaultModel: 'openai/gpt-oss-120b:free',
  timeoutMs: 10_000,
  providers: {
    openrouter: {
      apiKey: 'openrouter-key',
      baseUrl: 'https://openrouter.ai/api/v1',
      siteUrl: 'https://medic.pub',
      appName: 'Medic.pub'
    },
    openai: {
      apiKey: 'openai-key',
      baseUrl: 'https://api.openai.com/v1'
    },
    ollama: {
      baseUrl: 'http://localhost:11434'
    },
    perplexity: {
      apiKey: 'perplexity-key',
      baseUrl: 'https://api.perplexity.ai'
    },
    anthropic: {
      apiKey: 'anthropic-key',
      baseUrl: 'https://api.anthropic.com'
    }
  }
};

const request: AiGatewayRequest = {
  messages: [
    { role: 'system', content: 'Return JSON only.' },
    { role: 'user', content: 'Summarize this document.' }
  ]
};

describe('AI gateway providers', () => {
  it('blocks model calls when AI features are disabled', async () => {
    await expect(
      runAiCompletion(request, { ...baseConfig, enabled: false }, vi.fn<typeof fetch>())
    ).rejects.toMatchObject({
      code: 'AI_DISABLED'
    });
  });

  it('calls OpenRouter using the OpenAI-compatible chat completions shape', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        model: 'openrouter/free-model',
        choices: [{ message: { content: '{"ok":true}' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
      })
    );

    const response = await runAiCompletion(request, baseConfig, fetcher);
    const [url, init] = fetcher.mock.calls[0]!;
    const headers = (init as RequestInit).headers as Record<string, string>;
    const body = JSON.parse(String((init as RequestInit).body));

    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(headers.authorization).toBe('Bearer openrouter-key');
    expect(headers['HTTP-Referer']).toBe('https://medic.pub');
    expect(headers['X-Title']).toBe('Medic.pub');
    expect(body.model).toBe('openai/gpt-oss-120b:free');
    expect(body.messages).toHaveLength(2);
    expect(response).toMatchObject({
      provider: 'openrouter',
      model: 'openrouter/free-model',
      content: '{"ok":true}',
      usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 }
    });
  });

  it('calls Ollama locally without an API key', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        model: 'llama3.2',
        message: { content: '{"summary":"local"}' }
      })
    );

    const response = await runAiCompletion({ ...request, provider: 'ollama', model: 'llama3.2' }, baseConfig, fetcher);
    const [url, init] = fetcher.mock.calls[0]!;
    const body = JSON.parse(String((init as RequestInit).body));

    expect(url).toBe('http://localhost:11434/api/chat');
    expect(body.stream).toBe(false);
    expect(body.options.num_predict).toBe(800);
    expect(response).toMatchObject({
      provider: 'ollama',
      model: 'llama3.2',
      content: '{"summary":"local"}'
    });
  });

  it('calls Anthropic messages with system text separated from user messages', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        model: 'claude-sonnet',
        content: [{ type: 'text', text: '{"brief":"ready"}' }],
        usage: { input_tokens: 20, output_tokens: 7 }
      })
    );

    const response = await runAiCompletion(
      { ...request, provider: 'anthropic', model: 'claude-sonnet' },
      baseConfig,
      fetcher
    );
    const [url, init] = fetcher.mock.calls[0]!;
    const headers = (init as RequestInit).headers as Record<string, string>;
    const body = JSON.parse(String((init as RequestInit).body));

    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(headers['x-api-key']).toBe('anthropic-key');
    expect(body.system).toBe('Return JSON only.');
    expect(body.messages).toEqual([{ role: 'user', content: 'Summarize this document.' }]);
    expect(response).toMatchObject({
      provider: 'anthropic',
      model: 'claude-sonnet',
      content: '{"brief":"ready"}',
      usage: { inputTokens: 20, outputTokens: 7 }
    });
  });

  it('returns safe provider errors without including prompt text', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: 'bad key' }, { status: 401 }));

    await expect(runAiCompletion(request, baseConfig, fetcher)).rejects.toSatisfy((error: unknown) => {
      expect(error).toBeInstanceOf(AiGatewayError);
      expect(String((error as Error).message)).not.toContain('Summarize this document');
      expect(error).toMatchObject({ code: 'AI_PROVIDER_HTTP_ERROR', status: 401 });
      return true;
    });
  });
});

const jsonResponse = (body: unknown, init?: ResponseInit): Response =>
  new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { 'content-type': 'application/json' }
  });
