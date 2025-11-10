import {
  createProviderDefinedToolFactoryWithOutputSchema,
  lazySchema,
  zodSchema,
} from '@ai-sdk/provider-utils';
import { z } from 'zod/v4';

export const fileSearchArgsSchema = lazySchema(() =>
  zodSchema(
    z.object({
      // OpenAI-compatibility placeholders (rejected if set):
      filters: z.never().optional(),
      ranking_options: z.never().optional(),
    }),
  ),
);

const fileSearchOutputSchema = lazySchema(() =>
  zodSchema(
    z.object({
      results: z
        .array(
          z.object({
            content: z.string(),
            filename: z.string().optional(),
            score: z.number().optional(),
          }),
        )
        .describe('search results from the knowledge base'),
    }),
  ),
);

const fileSearchToolFactory = createProviderDefinedToolFactoryWithOutputSchema({
  id: 'xai.file_search',
  name: 'file_search',
  inputSchema: lazySchema(() => zodSchema(z.object({}))),
  outputSchema: fileSearchOutputSchema,
});

export const fileSearch = (
  args: Parameters<typeof fileSearchToolFactory>[0] = {},
) => fileSearchToolFactory(args);
