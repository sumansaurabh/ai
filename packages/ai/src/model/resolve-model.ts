import { gateway } from '@ai-sdk/gateway';
import {
  EmbeddingModelV3,
  LanguageModelV3,
  ProviderV3,
  SpeechModelV3,
  TranscriptionModelV3,
} from '@ai-sdk/provider';
import { UnsupportedModelVersionError } from '../error';
import { EmbeddingModel } from '../types/embedding-model';
import { LanguageModel } from '../types/language-model';
import { SpeechModel } from '../types/speech-model';
import { TranscriptionModel } from '../types/transcription-model';
import { asEmbeddingModelV3 } from './as-embedding-model-v3';
import { asLanguageModelV3 } from './as-language-model-v3';
import { asSpeechModelV3 } from './as-speech-model-v3';
import { asTranscriptionModelV3 } from './as-transcription-model-v3';

/**
 * Resolves a language model specification to a concrete LanguageModelV3 instance.
 *
 * This function handles multiple input formats:
 * - String model IDs (e.g., "openai:gpt-4") - resolved via the global provider
 * - Model objects with v2 or v3 specification - upgraded to v3 if needed
 *
 * The global provider is used to resolve string model IDs, which defaults to
 * the AI SDK gateway but can be customized via `AI_SDK_DEFAULT_PROVIDER`.
 *
 * @param model - The model to resolve. Can be a string ID or a model object.
 * @returns A LanguageModelV3 instance ready for text generation.
 * @throws {UnsupportedModelVersionError} If the model uses an unsupported specification version.
 *
 * @example
 * ```typescript
 * // Resolve from string ID
 * const model1 = resolveLanguageModel('openai:gpt-4');
 *
 * // Resolve from model object
 * const model2 = resolveLanguageModel(openai('gpt-4'));
 * ```
 */
export function resolveLanguageModel(model: LanguageModel): LanguageModelV3 {
  if (typeof model !== 'string') {
    if (
      model.specificationVersion !== 'v3' &&
      model.specificationVersion !== 'v2'
    ) {
      const unsupportedModel: any = model;
      throw new UnsupportedModelVersionError({
        version: unsupportedModel.specificationVersion,
        provider: unsupportedModel.provider,
        modelId: unsupportedModel.modelId,
      });
    }

    return asLanguageModelV3(model);
  }

  return getGlobalProvider().languageModel(model);
}

/**
 * Resolves an embedding model specification to a concrete EmbeddingModelV3 instance.
 *
 * This function handles multiple input formats:
 * - String model IDs (e.g., "openai:text-embedding-3-small") - resolved via the global provider
 * - Model objects with v2 or v3 specification - upgraded to v3 if needed
 *
 * Embedding models convert text or other values into vector representations,
 * useful for semantic search, clustering, and similarity comparisons.
 *
 * @template VALUE - The type of values to embed (defaults to string).
 * @param model - The embedding model to resolve. Can be a string ID or a model object.
 * @returns An EmbeddingModelV3 instance ready for embedding generation.
 * @throws {UnsupportedModelVersionError} If the model uses an unsupported specification version.
 *
 * @example
 * ```typescript
 * // Resolve from string ID
 * const model1 = resolveEmbeddingModel('openai:text-embedding-3-small');
 *
 * // Resolve from model object with custom value type
 * const model2 = resolveEmbeddingModel<{ text: string }>(customEmbeddingModel);
 * ```
 */
export function resolveEmbeddingModel<VALUE = string>(
  model: EmbeddingModel<VALUE>,
): EmbeddingModelV3<VALUE> {
  if (typeof model !== 'string') {
    if (
      model.specificationVersion !== 'v3' &&
      model.specificationVersion !== 'v2'
    ) {
      const unsupportedModel: any = model;
      throw new UnsupportedModelVersionError({
        version: unsupportedModel.specificationVersion,
        provider: unsupportedModel.provider,
        modelId: unsupportedModel.modelId,
      });
    }

    return asEmbeddingModelV3(model);
  }

  // TODO AI SDK 6: figure out how to cleanly support different generic types
  return getGlobalProvider().textEmbeddingModel(
    model,
  ) as EmbeddingModelV3<VALUE>;
}

/**
 * Resolves a transcription model specification to a concrete TranscriptionModelV3 instance.
 *
 * This function handles multiple input formats:
 * - String model IDs (e.g., "openai:whisper-1") - resolved via the global provider
 * - Model objects with v2 or v3 specification - upgraded to v3 if needed
 *
 * Transcription models convert audio input into text, supporting features like
 * speech-to-text, language detection, and timestamp generation.
 *
 * @param model - The transcription model to resolve. Can be a string ID or a model object.
 * @returns A TranscriptionModelV3 instance, or undefined if the provider doesn't support transcription.
 * @throws {UnsupportedModelVersionError} If the model uses an unsupported specification version.
 *
 * @example
 * ```typescript
 * // Resolve from string ID
 * const model1 = resolveTranscriptionModel('openai:whisper-1');
 *
 * // Resolve from model object
 * const model2 = resolveTranscriptionModel(openai.transcription('whisper-1'));
 * ```
 */
export function resolveTranscriptionModel(
  model: TranscriptionModel,
): TranscriptionModelV3 | undefined {
  if (typeof model !== 'string') {
    if (
      model.specificationVersion !== 'v3' &&
      model.specificationVersion !== 'v2'
    ) {
      const unsupportedModel: any = model;
      throw new UnsupportedModelVersionError({
        version: unsupportedModel.specificationVersion,
        provider: unsupportedModel.provider,
        modelId: unsupportedModel.modelId,
      });
    }
    return asTranscriptionModelV3(model);
  }

  return getGlobalProvider().transcriptionModel?.(model);
}

/**
 * Resolves a speech model specification to a concrete SpeechModelV3 instance.
 *
 * This function handles multiple input formats:
 * - String model IDs (e.g., "openai:tts-1") - resolved via the global provider
 * - Model objects with v2 or v3 specification - upgraded to v3 if needed
 *
 * Speech models convert text input into audio output (text-to-speech),
 * supporting various voices, languages, and audio formats.
 *
 * @param model - The speech model to resolve. Can be a string ID or a model object.
 * @returns A SpeechModelV3 instance, or undefined if the provider doesn't support speech.
 * @throws {UnsupportedModelVersionError} If the model uses an unsupported specification version.
 *
 * @example
 * ```typescript
 * // Resolve from string ID
 * const model1 = resolveSpeechModel('openai:tts-1');
 *
 * // Resolve from model object
 * const model2 = resolveSpeechModel(openai.speech('tts-1'));
 * ```
 */
export function resolveSpeechModel(
  model: SpeechModel,
): SpeechModelV3 | undefined {
  if (typeof model !== 'string') {
    if (
      model.specificationVersion !== 'v3' &&
      model.specificationVersion !== 'v2'
    ) {
      const unsupportedModel: any = model;
      throw new UnsupportedModelVersionError({
        version: unsupportedModel.specificationVersion,
        provider: unsupportedModel.provider,
        modelId: unsupportedModel.modelId,
      });
    }
    return asSpeechModelV3(model);
  }

  return getGlobalProvider().speechModel?.(model);
}

/**
 * Gets the global provider instance for resolving string model IDs.
 *
 * This function returns the provider set via `AI_SDK_DEFAULT_PROVIDER` global variable,
 * or falls back to the AI SDK gateway which supports multi-provider model routing.
 *
 * The global provider can be customized to:
 * - Use a specific provider by default (e.g., OpenAI, Anthropic)
 * - Route through a custom gateway or proxy
 * - Implement custom model resolution logic
 *
 * @returns The global ProviderV3 instance.
 *
 * @example
 * ```typescript
 * // Set custom default provider globally
 * globalThis.AI_SDK_DEFAULT_PROVIDER = openai;
 *
 * // Now all string model IDs will use OpenAI
 * const model = resolveLanguageModel('gpt-4');
 * ```
 */
function getGlobalProvider(): ProviderV3 {
  return globalThis.AI_SDK_DEFAULT_PROVIDER ?? gateway;
}
