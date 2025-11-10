import { InvalidArgumentError } from '@ai-sdk/provider';
import { safeValidateTypes } from './validate-types';
import { FlexibleSchema } from './schema';

/**
 * Parses and validates provider-specific options from a configuration object.
 *
 * This function extracts options for a specific AI provider (e.g., OpenAI, Anthropic)
 * from a larger configuration object and validates them against a schema. It's used
 * to ensure provider options are correctly typed and formatted before passing them
 * to the provider's API.
 *
 * @param provider - The name of the provider to extract options for
 * @param providerOptions - Object containing options for multiple providers, keyed by provider name
 * @param schema - Validation schema to check the provider options against
 * @returns The parsed and validated provider options, or undefined if no options are provided
 * @throws {InvalidArgumentError} If the provider options fail schema validation
 *
 * @example
 * const options = await parseProviderOptions({
 *   provider: 'openai',
 *   providerOptions: {
 *     openai: { organization: 'my-org', user: 'user-123' },
 *     anthropic: { version: '2023-06-01' }
 *   },
 *   schema: openaiOptionsSchema
 * });
 * // Returns: { organization: 'my-org', user: 'user-123' }
 */
export async function parseProviderOptions<OPTIONS>({
  provider,
  providerOptions,
  schema,
}: {
  provider: string;
  providerOptions: Record<string, unknown> | undefined;
  schema: FlexibleSchema<OPTIONS>;
}): Promise<OPTIONS | undefined> {
  if (providerOptions?.[provider] == null) {
    return undefined;
  }

  const parsedProviderOptions = await safeValidateTypes<OPTIONS | undefined>({
    value: providerOptions[provider],
    schema,
  });

  if (!parsedProviderOptions.success) {
    throw new InvalidArgumentError({
      argument: 'providerOptions',
      message: `invalid ${provider} provider options`,
      cause: parsedProviderOptions.error,
    });
  }

  return parsedProviderOptions.value;
}
