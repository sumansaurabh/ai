import {
  createProviderDefinedToolFactoryWithOutputSchema,
  lazySchema,
  zodSchema,
} from '@ai-sdk/provider-utils';
import { z } from 'zod/v4';

export const codeExecutionArgsSchema = lazySchema(() =>
  zodSchema(
    z.object({
      // OpenAI-compatibility placeholder that is not supported
      container: z.never().optional(),
    }),
  ),
);

const codeExecutionOutputSchema = lazySchema(() =>
  zodSchema(
    z.object({
      output: z.string().describe('the output of the code execution'),
      error: z.string().optional().describe('any error that occurred'),
    }),
  ),
);

const codeExecutionToolFactory =
  createProviderDefinedToolFactoryWithOutputSchema({
    id: 'xai.code_execution',
    name: 'code_execution',
    inputSchema: lazySchema(() => zodSchema(z.object({}))),
    outputSchema: codeExecutionOutputSchema,
  });

export const codeExecution = (
  args: Parameters<typeof codeExecutionToolFactory>[0] = {},
) => codeExecutionToolFactory(args);
