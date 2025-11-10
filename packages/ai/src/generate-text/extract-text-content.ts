import { LanguageModelV3Content, LanguageModelV3Text } from '@ai-sdk/provider';

/**
 * Extracts and concatenates text content from a language model response.
 *
 * This function filters content parts to include only text-type content,
 * then joins all text segments into a single string. This is useful for
 * processing model responses that may contain mixed content types
 * (text, images, tool calls, etc.) when you only need the text output.
 *
 * @param content - An array of content parts from a language model response.
 *                  May include text, images, tool calls, and other content types.
 * @returns The concatenated text content, or undefined if no text content is present.
 *
 * @example
 * ```typescript
 * const content = [
 *   { type: 'text', text: 'Hello ' },
 *   { type: 'image', image: '...' },
 *   { type: 'text', text: 'world!' }
 * ];
 * const text = extractTextContent(content);
 * // Returns: 'Hello world!'
 * ```
 */
export function extractTextContent(
  content: LanguageModelV3Content[],
): string | undefined {
  const parts = content.filter(
    (content): content is LanguageModelV3Text => content.type === 'text',
  );

  if (parts.length === 0) {
    return undefined;
  }

  return parts.map(content => content.text).join('');
}
