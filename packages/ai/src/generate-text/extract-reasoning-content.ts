import {
  LanguageModelV3Content,
  LanguageModelV3Reasoning,
} from '@ai-sdk/provider';

/**
 * Extracts reasoning content from a language model response.
 *
 * Some language models (like OpenAI's o1 series) generate reasoning steps
 * as part of their response. This function filters content to include only
 * reasoning-type parts and joins them with newlines.
 *
 * Reasoning content typically represents the model's internal thought process
 * or chain-of-thought before generating the final response.
 *
 * @param content - An array of content parts from a language model response.
 * @returns The concatenated reasoning content joined with newlines,
 *          or undefined if no reasoning content is present.
 *
 * @example
 * ```typescript
 * const content = [
 *   { type: 'reasoning', text: 'Let me think about this problem...' },
 *   { type: 'reasoning', text: 'First, I need to consider...' },
 *   { type: 'text', text: 'The answer is 42.' }
 * ];
 * const reasoning = extractReasoningContent(content);
 * // Returns: 'Let me think about this problem...\nFirst, I need to consider...'
 * ```
 */
export function extractReasoningContent(
  content: LanguageModelV3Content[],
): string | undefined {
  const parts = content.filter(
    (content): content is LanguageModelV3Reasoning =>
      content.type === 'reasoning',
  );

  return parts.length === 0
    ? undefined
    : parts.map(content => content.text).join('\n');
}
