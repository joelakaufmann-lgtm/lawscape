import Anthropic from '@anthropic-ai/sdk';

export async function generateJustice(env, params) {
  const client = new Anthropic({
    apiKey: env.JUSTICES_API_KEY.trim(), timeout: 20000, maxRetries: 0, logLevel: 'off',
  });
  return client.messages.create(params);
}
