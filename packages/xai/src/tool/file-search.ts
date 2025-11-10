import {
  createProviderDefinedToolFactoryWithOutputSchema,
  lazySchema,
  zodSchema,
} from '@ai-sdk/provider-utils';
import { z } from 'zod/v4';

export const fileSearchArgsSchema = lazySchema(() =>
  zodSchema(
    z.object({
      // OpenAI-compatibility placeholders that are not supported
      filters: z.never().optional(),
      ranking_options: z.never().optional(),
    }),
  ),
);

const fileSearchOutputSchema = lazySchema(() =>
  zodSchema(
    z.object({
      results: z.array(
        z.object({
          file_id: z.string(),
          file_name: z.string(),
          content: z.string(),
          score: z.number(),
        }),
      ),
    }),
  ),
);

const fileSearchToolFactory = createProviderDefinedToolFactoryWithOutputSchema<
  Record<string, never>,
  {
    results: Array<{
      file_id: string;
      file_name: string;
      content: string;
      score: number;
    }>;
  },
  Record<string, never>
>({
  id: 'xai.file_search',
  name: 'file_search',
  inputSchema: lazySchema(() => zodSchema(z.object({}))),
  outputSchema: fileSearchOutputSchema,
});

export const fileSearch = (
  args: Parameters<typeof fileSearchToolFactory>[0] = {},
) => fileSearchToolFactory(args);
