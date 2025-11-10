import { convertBase64ToUint8Array } from '@ai-sdk/provider-utils';

/**
 * Known image format signatures for media type detection.
 *
 * Each signature contains a media type and the byte prefix (magic number)
 * that identifies files of that type. The detection logic checks the first
 * few bytes of a file against these signatures.
 *
 * Supported formats: GIF, PNG, JPEG, WebP, BMP, TIFF, AVIF, HEIC
 */
export const imageMediaTypeSignatures = [
  {
    mediaType: 'image/gif' as const,
    bytesPrefix: [0x47, 0x49, 0x46], // GIF
  },
  {
    mediaType: 'image/png' as const,
    bytesPrefix: [0x89, 0x50, 0x4e, 0x47], // PNG
  },
  {
    mediaType: 'image/jpeg' as const,
    bytesPrefix: [0xff, 0xd8], // JPEG
  },
  {
    mediaType: 'image/webp' as const,
    bytesPrefix: [
      0x52,
      0x49,
      0x46,
      0x46, // "RIFF"
      null,
      null,
      null,
      null, // file size (variable)
      0x57,
      0x45,
      0x42,
      0x50, // "WEBP"
    ],
  },
  {
    mediaType: 'image/bmp' as const,
    bytesPrefix: [0x42, 0x4d],
  },
  {
    mediaType: 'image/tiff' as const,
    bytesPrefix: [0x49, 0x49, 0x2a, 0x00],
  },
  {
    mediaType: 'image/tiff' as const,
    bytesPrefix: [0x4d, 0x4d, 0x00, 0x2a],
  },
  {
    mediaType: 'image/avif' as const,
    bytesPrefix: [
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66,
    ],
  },
  {
    mediaType: 'image/heic' as const,
    bytesPrefix: [
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63,
    ],
  },
] as const;

/**
 * Known audio format signatures for media type detection.
 *
 * Each signature contains a media type and the byte prefix (magic number)
 * that identifies files of that type. Multiple MPEG signatures handle
 * different MPEG layer and bitrate combinations.
 *
 * Supported formats: MPEG (MP3), WAV, OGG, FLAC, AAC, MP4, WebM
 */
export const audioMediaTypeSignatures = [
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xfb],
  },
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xfa],
  },
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xf3],
  },
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xf2],
  },
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xe3],
  },
  {
    mediaType: 'audio/mpeg' as const,
    bytesPrefix: [0xff, 0xe2],
  },
  {
    mediaType: 'audio/wav' as const,
    bytesPrefix: [
      0x52, // R
      0x49, // I
      0x46, // F
      0x46, // F
      null,
      null,
      null,
      null,
      0x57, // W
      0x41, // A
      0x56, // V
      0x45, // E
    ],
  },
  {
    mediaType: 'audio/ogg' as const,
    bytesPrefix: [0x4f, 0x67, 0x67, 0x53],
  },
  {
    mediaType: 'audio/flac' as const,
    bytesPrefix: [0x66, 0x4c, 0x61, 0x43],
  },
  {
    mediaType: 'audio/aac' as const,
    bytesPrefix: [0x40, 0x15, 0x00, 0x00],
  },
  {
    mediaType: 'audio/mp4' as const,
    bytesPrefix: [0x66, 0x74, 0x79, 0x70],
  },
  {
    mediaType: 'audio/webm',
    bytesPrefix: [0x1a, 0x45, 0xdf, 0xa3],
  },
] as const;

/**
 * Removes ID3 metadata tags from audio data.
 *
 * ID3 tags are metadata containers used primarily in MP3 files to store
 * information like title, artist, and album. These tags appear at the
 * beginning of the file and can interfere with format detection.
 *
 * @param data - The audio data as a Uint8Array or base64 string.
 * @returns The data with ID3 tags removed.
 */
const stripID3 = (data: Uint8Array | string) => {
  const bytes =
    typeof data === 'string' ? convertBase64ToUint8Array(data) : data;
  const id3Size =
    ((bytes[6] & 0x7f) << 21) |
    ((bytes[7] & 0x7f) << 14) |
    ((bytes[8] & 0x7f) << 7) |
    (bytes[9] & 0x7f);

  // The raw MP3 starts here
  return bytes.slice(id3Size + 10);
};

/**
 * Strips ID3 tags from data if they are present.
 *
 * Checks for the ID3 tag marker ('ID3' or 'SUQz' in base64) at the start
 * of the data, and removes the entire ID3 block if found.
 *
 * @param data - The data to process, as Uint8Array or base64 string.
 * @returns The data with ID3 tags removed if present, otherwise unchanged.
 */
function stripID3TagsIfPresent(data: Uint8Array | string): Uint8Array | string {
  const hasId3 =
    (typeof data === 'string' && data.startsWith('SUQz')) ||
    (typeof data !== 'string' &&
      data.length > 10 &&
      data[0] === 0x49 && // 'I'
      data[1] === 0x44 && // 'D'
      data[2] === 0x33); // '3'

  return hasId3 ? stripID3(data) : data;
}

/**
 * Detects the IANA media type (MIME type) of a file by analyzing its byte signature.
 *
 * This function uses "magic number" detection - examining the first few bytes
 * of a file to identify its format. This is more reliable than file extensions,
 * which can be incorrect or missing.
 *
 * The detection process:
 * 1. Strips ID3 tags from audio files (MP3 metadata)
 * 2. Converts base64 data to bytes if needed
 * 3. Compares the byte prefix against known signatures
 * 4. Returns the first matching media type
 *
 * Supports both binary data (Uint8Array) and base64-encoded strings.
 *
 * @param data - The file data to analyze. Can be raw bytes or base64 string.
 * @param signatures - The list of format signatures to check against.
 *                     Use imageMediaTypeSignatures or audioMediaTypeSignatures.
 * @returns The detected IANA media type (e.g., 'image/png', 'audio/mp3'),
 *          or undefined if no signature matches.
 *
 * @example
 * ```typescript
 * // Detect image format
 * const imageType = detectMediaType({
 *   data: imageBytes,
 *   signatures: imageMediaTypeSignatures
 * });
 * // Returns: 'image/png', 'image/jpeg', etc.
 *
 * // Detect audio format from base64
 * const audioType = detectMediaType({
 *   data: base64AudioData,
 *   signatures: audioMediaTypeSignatures
 * });
 * // Returns: 'audio/mpeg', 'audio/wav', etc.
 * ```
 */
export function detectMediaType({
  data,
  signatures,
}: {
  data: Uint8Array | string;
  signatures: typeof audioMediaTypeSignatures | typeof imageMediaTypeSignatures;
}): (typeof signatures)[number]['mediaType'] | undefined {
  const processedData = stripID3TagsIfPresent(data);

  // Convert the first ~18 bytes (24 base64 chars) for consistent detection logic:
  const bytes =
    typeof processedData === 'string'
      ? convertBase64ToUint8Array(
          processedData.substring(0, Math.min(processedData.length, 24)),
        )
      : processedData;

  for (const signature of signatures) {
    if (
      bytes.length >= signature.bytesPrefix.length &&
      signature.bytesPrefix.every(
        (byte, index) => byte === null || bytes[index] === byte,
      )
    ) {
      return signature.mediaType;
    }
  }

  return undefined;
}
