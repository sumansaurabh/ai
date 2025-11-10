import {
  createProviderDefinedToolFactoryWithOutputSchema,
  lazySchema,
  zodSchema,
} from '@ai-sdk/provider-utils';
import { z } from 'zod/v4';

export const webSearchArgsSchema = lazySchema(() =>
  zodSchema(
    z
      .object({
        allowedDomains: z.array(z.string()).max(5).optional(),
        excludedDomains: z.array(z.string()).max(5).optional(),
        enableImageUnderstanding: z.boolean().optional(),
      })
      .strict()
      .refine(
        data => {
          // Ensure allowedDomains and excludedDomains are not used together
          return !(data.allowedDomains && data.excludedDomains);
        },
        {
          message:
            'allowedDomains and excludedDomains cannot be used together',
        },
      )
      .refine(
        data => {
          // Reject unsupported OpenAI-compatibility placeholders
          const unsupportedFields = [
            'external_web_access',
            'search_context_size',
            'user_location',
          ];
          return !unsupportedFields.some(field => field in data);
        },
        {
          message:
            'Unsupported fields: external_web_access, search_context_size, and user_location are not supported',
        },
      ),
  ),
);

const webSearchOutputSchema = lazySchema(() =>
  zodSchema(
    z.object({
      query: z.string(),
      sources: z.array(
        z.object({
          title: z.string(),
          url: z.string(),
          snippet: z.string(),
        }),
      ),
    }),
  ),
);

const webSearchToolFactory = createProviderDefinedToolFactoryWithOutputSchema<
  Record<string, never>,
  {
    query: string;
    sources: Array<{
      title: string;
      url: string;
      snippet: string;
    }>;
  },
  {
    allowedDomains?: string[];
    excludedDomains?: string[];
    enableImageUnderstanding?: boolean;
  }
>({
  id: 'xai.web_search',
  name: 'web_search',
  inputSchema: lazySchema(() => zodSchema(z.object({}))),
  outputSchema: webSearchOutputSchema,
});

export const webSearch = (
  args: Parameters<typeof webSearchToolFactory>[0] = {},
) => webSearchToolFactory(args);
