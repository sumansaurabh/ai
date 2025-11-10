import {
  JSONSchema7,
  LanguageModelV3Message,
  LanguageModelV3Prompt,
} from '@ai-sdk/provider';

const DEFAULT_SCHEMA_PREFIX = 'JSON schema:';
const DEFAULT_SCHEMA_SUFFIX =
  'You MUST answer with a JSON object that matches the JSON schema above.';
const DEFAULT_GENERIC_SUFFIX = 'You MUST answer with JSON.';

/**
 * Injects JSON schema instructions into a prompt string for structured output.
 *
 * This function augments a prompt with JSON schema information and instructions,
 * helping language models generate properly formatted JSON responses. It's used
 * by providers that support JSON mode but need explicit schema instructions in
 * the prompt rather than through native API parameters.
 *
 * @param prompt - The original prompt text
 * @param schema - Optional JSON Schema definition for the expected response structure
 * @param schemaPrefix - Text to display before the schema (defaults to 'JSON schema:')
 * @param schemaSuffix - Instructions after the schema (defaults based on whether schema is provided)
 * @returns A combined prompt string with JSON instructions injected
 *
 * @example
 * const enhanced = injectJsonInstruction({
 *   prompt: 'Extract user information',
 *   schema: { type: 'object', properties: { name: { type: 'string' } } }
 * });
 * // Returns:
 * // "Extract user information
 * //
 * // JSON schema:
 * // {"type":"object","properties":{"name":{"type":"string"}}}
 * // You MUST answer with a JSON object that matches the JSON schema above."
 */
export function injectJsonInstruction({
  prompt,
  schema,
  schemaPrefix = schema != null ? DEFAULT_SCHEMA_PREFIX : undefined,
  schemaSuffix = schema != null
    ? DEFAULT_SCHEMA_SUFFIX
    : DEFAULT_GENERIC_SUFFIX,
}: {
  prompt?: string;
  schema?: JSONSchema7;
  schemaPrefix?: string;
  schemaSuffix?: string;
}): string {
  return [
    prompt != null && prompt.length > 0 ? prompt : undefined,
    prompt != null && prompt.length > 0 ? '' : undefined, // add a newline if prompt is not null
    schemaPrefix,
    schema != null ? JSON.stringify(schema) : undefined,
    schemaSuffix,
  ]
    .filter(line => line != null)
    .join('\n');
}

/**
 * Injects JSON schema instructions into a message array by modifying the system message.
 *
 * This function enhances conversation messages with JSON schema instructions by either
 * modifying an existing system message or creating a new one. It ensures the language
 * model receives proper JSON formatting instructions within the message flow.
 *
 * @param messages - Array of conversation messages (user, assistant, system)
 * @param schema - Optional JSON Schema definition for the expected response structure
 * @param schemaPrefix - Text to display before the schema
 * @param schemaSuffix - Instructions after the schema
 * @returns A new message array with JSON instructions injected into the system message
 *
 * Behavior:
 * - If first message is a system message: enhances its content with JSON instructions
 * - If no system message exists: creates one with JSON instructions at the beginning
 *
 * @example
 * const messages = [
 *   { role: 'user', content: 'Extract the name' }
 * ];
 * const enhanced = injectJsonInstructionIntoMessages({
 *   messages,
 *   schema: { type: 'object', properties: { name: { type: 'string' } } }
 * });
 * // Returns: [
 * //   { role: 'system', content: 'JSON schema:\n...\nYou MUST answer with a JSON object...' },
 * //   { role: 'user', content: 'Extract the name' }
 * // ]
 */
export function injectJsonInstructionIntoMessages({
  messages,
  schema,
  schemaPrefix,
  schemaSuffix,
}: {
  messages: LanguageModelV3Prompt;
  schema?: JSONSchema7;
  schemaPrefix?: string;
  schemaSuffix?: string;
}): LanguageModelV3Prompt {
  const systemMessage: LanguageModelV3Message =
    messages[0]?.role === 'system'
      ? { ...messages[0] }
      : { role: 'system', content: '' };

  systemMessage.content = injectJsonInstruction({
    prompt: systemMessage.content,
    schema,
    schemaPrefix,
    schemaSuffix,
  });

  return [
    systemMessage,
    ...(messages[0]?.role === 'system' ? messages.slice(1) : messages),
  ];
}
