import { LoadAPIKeyError } from '@ai-sdk/provider';

/**
 * Loads and validates an API key from either a direct parameter or environment variable.
 *
 * This function implements a secure API key loading strategy with comprehensive validation
 * and helpful error messages. It prioritizes explicitly provided keys over environment
 * variables and ensures the key is always a valid string.
 *
 * @param apiKey - The API key provided directly (takes precedence over environment variable)
 * @param environmentVariableName - The name of the environment variable to check if apiKey is not provided
 * @param apiKeyParameterName - The name of the parameter in error messages (defaults to 'apiKey')
 * @param description - Human-readable description of the provider (e.g., 'OpenAI', 'Anthropic')
 * @returns The validated API key as a string
 * @throws {LoadAPIKeyError} If the API key is missing, invalid type, or environment is unsupported
 *
 * Error scenarios:
 * - apiKey is provided but not a string
 * - No apiKey provided and running in browser (no process.env)
 * - No apiKey provided and environment variable is not set
 * - Environment variable exists but is not a string
 *
 * @example
 * // Using direct API key
 * const key = loadApiKey({
 *   apiKey: 'sk-...',
 *   environmentVariableName: 'OPENAI_API_KEY',
 *   description: 'OpenAI'
 * });
 *
 * @example
 * // Using environment variable
 * const key = loadApiKey({
 *   apiKey: undefined,
 *   environmentVariableName: 'ANTHROPIC_API_KEY',
 *   apiKeyParameterName: 'apiKey',
 *   description: 'Anthropic'
 * });
 */
export function loadApiKey({
  apiKey,
  environmentVariableName,
  apiKeyParameterName = 'apiKey',
  description,
}: {
  apiKey: string | undefined;
  environmentVariableName: string;
  apiKeyParameterName?: string;
  description: string;
}): string {
  if (typeof apiKey === 'string') {
    return apiKey;
  }

  if (apiKey != null) {
    throw new LoadAPIKeyError({
      message: `${description} API key must be a string.`,
    });
  }

  if (typeof process === 'undefined') {
    throw new LoadAPIKeyError({
      message: `${description} API key is missing. Pass it using the '${apiKeyParameterName}' parameter. Environment variables is not supported in this environment.`,
    });
  }

  apiKey = process.env[environmentVariableName];

  if (apiKey == null) {
    throw new LoadAPIKeyError({
      message: `${description} API key is missing. Pass it using the '${apiKeyParameterName}' parameter or the ${environmentVariableName} environment variable.`,
    });
  }

  if (typeof apiKey !== 'string') {
    throw new LoadAPIKeyError({
      message: `${description} API key must be a string. The value of the ${environmentVariableName} environment variable is not a string.`,
    });
  }

  return apiKey;
}
