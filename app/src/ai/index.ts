import { ClaudeProvider } from './claude';
import { GeminiProvider } from './gemini';
import { MockProvider } from './mock';
import type { AIProvider } from './provider';

export type { AIProvider, PhotoInput } from './provider';

/**
 * Elige el proveedor con variables de .env.local:
 *   EXPO_PUBLIC_AI_PROVIDER = claude | gemini | mock   (mock si no hay)
 *   EXPO_PUBLIC_ANTHROPIC_API_KEY, EXPO_PUBLIC_CLAUDE_MODEL, EXPO_PUBLIC_AI_BASE_URL
 *   EXPO_PUBLIC_GEMINI_API_KEY, EXPO_PUBLIC_GEMINI_MODEL
 */
function createProvider(): AIProvider {
  const which = process.env.EXPO_PUBLIC_AI_PROVIDER ?? 'mock';
  if (which === 'claude') {
    const key = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
    if (!key) throw new Error('Falta EXPO_PUBLIC_ANTHROPIC_API_KEY en .env.local');
    return new ClaudeProvider(
      key,
      process.env.EXPO_PUBLIC_CLAUDE_MODEL ?? 'claude-opus-5-5',
      process.env.EXPO_PUBLIC_AI_BASE_URL,
    );
  }
  if (which === 'gemini') {
    const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!key) throw new Error('Falta EXPO_PUBLIC_GEMINI_API_KEY en .env.local');
    return new GeminiProvider(key, process.env.EXPO_PUBLIC_GEMINI_MODEL ?? '');
  }
  return new MockProvider();
}

export const ai: AIProvider = createProvider();
