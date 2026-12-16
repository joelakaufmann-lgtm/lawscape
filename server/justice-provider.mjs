import Anthropic from '@anthropic-ai/sdk';

export async function generateJustice(env, params) {
  const client = new Anthropic({
    apiKey: env.JUSTICES_API_KEY.trim(), timeout: 20000, maxRetries: 0, logLevel: 'off',
  });
  try {
    return await client.messages.create(params);
  } catch (error) {
    // SDK 1.3 inherits the generic Error name. Keep its type check here so
    // the shared handler can identify timeouts without importing the SDK.
    if (error instanceof Anthropic.APIConnectionTimeoutError) error.name = 'APIConnectionTimeoutError';
    throw error;
  }
}
