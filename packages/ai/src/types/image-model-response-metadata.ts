/**
 * Metadata returned with image model generation responses.
 *
 * This type captures important metadata about image generation operations,
 * including timing information, model identification, and HTTP response headers.
 * The metadata is useful for debugging, monitoring, and tracking API usage.
 */
export type ImageModelResponseMetadata = {
  /**
   * Timestamp for the start of the generated response.
   */
  timestamp: Date;

  /**
   * The ID of the response model that was used to generate the response.
   */
  modelId: string;

  /**
   * Response headers.
   */
  headers?: Record<string, string>;
};
