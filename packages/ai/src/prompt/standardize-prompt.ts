import { InvalidPromptError } from '@ai-sdk/provider';
import { ModelMessage, safeValidateTypes } from '@ai-sdk/provider-utils';
import { z } from 'zod/v4';
import { modelMessageSchema } from './message';
import { Prompt } from './prompt';

/**
 * Represents a prompt in its standardized internal format.
 *
 * This is the canonical format used throughout the AI SDK after
 * converting from various user-facing prompt formats.
 */
export type StandardizedPrompt = {
  /**
   * System message that provides instructions and context to the model.
   * Optional - not all models support system messages.
   */
  system?: string;

  /**
   * Array of conversation messages in the standardized ModelMessage format.
   * Must contain at least one message.
   */
  messages: ModelMessage[];
};

/**
 * Standardizes a prompt from various input formats into a consistent internal format.
 *
 * This function handles multiple prompt input formats and normalizes them:
 * - String prompts: Converted to a single user message
 * - Array of messages: Used directly
 * - Prompt object with messages property: Extracted and validated
 *
 * The standardization process:
 * 1. Validates that either prompt or messages is provided (but not both)
 * 2. Validates the system message is a string if provided
 * 3. Converts string prompts to message arrays
 * 4. Validates all messages match the ModelMessage schema
 * 5. Ensures the messages array is not empty
 *
 * This ensures that all downstream code can work with a consistent
 * message format regardless of how the user provided the prompt.
 *
 * @param prompt - The prompt to standardize. Can be a string, message array,
 *                 or prompt object with various formats.
 * @returns A promise resolving to the standardized prompt with validated messages.
 * @throws {InvalidPromptError} If the prompt format is invalid, messages are empty,
 *                              or validation fails.
 *
 * @example
 * ```typescript
 * // String prompt
 * const result1 = await standardizePrompt({
 *   prompt: 'Hello, world!'
 * });
 * // Returns: { messages: [{ role: 'user', content: 'Hello, world!' }] }
 *
 * // Messages array
 * const result2 = await standardizePrompt({
 *   messages: [
 *     { role: 'user', content: 'What is AI?' },
 *     { role: 'assistant', content: 'AI is...' }
 *   ]
 * });
 *
 * // With system message
 * const result3 = await standardizePrompt({
 *   system: 'You are a helpful assistant.',
 *   prompt: 'Help me'
 * });
 * ```
 */
export async function standardizePrompt(
  prompt: Prompt,
): Promise<StandardizedPrompt> {
  if (prompt.prompt == null && prompt.messages == null) {
    throw new InvalidPromptError({
      prompt,
      message: 'prompt or messages must be defined',
    });
  }

  if (prompt.prompt != null && prompt.messages != null) {
    throw new InvalidPromptError({
      prompt,
      message: 'prompt and messages cannot be defined at the same time',
    });
  }

  // validate that system is a string
  if (prompt.system != null && typeof prompt.system !== 'string') {
    throw new InvalidPromptError({
      prompt,
      message: 'system must be a string',
    });
  }

  let messages: ModelMessage[];

  if (prompt.prompt != null && typeof prompt.prompt === 'string') {
    messages = [{ role: 'user', content: prompt.prompt }];
  } else if (prompt.prompt != null && Array.isArray(prompt.prompt)) {
    messages = prompt.prompt;
  } else if (prompt.messages != null) {
    messages = prompt.messages;
  } else {
    throw new InvalidPromptError({
      prompt,
      message: 'prompt or messages must be defined',
    });
  }

  if (messages.length === 0) {
    throw new InvalidPromptError({
      prompt,
      message: 'messages must not be empty',
    });
  }

  const validationResult = await safeValidateTypes({
    value: messages,
    schema: z.array(modelMessageSchema),
  });

  if (!validationResult.success) {
    throw new InvalidPromptError({
      prompt,
      message:
        'The messages must be a ModelMessage[]. ' +
        'If you have passed a UIMessage[], you can use convertToModelMessages to convert them.',
      cause: validationResult.error,
    });
  }

  return {
    messages,
    system: prompt.system,
  };
}
