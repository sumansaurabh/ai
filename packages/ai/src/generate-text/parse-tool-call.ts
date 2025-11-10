import { LanguageModelV3ToolCall } from '@ai-sdk/provider';
import {
  asSchema,
  ModelMessage,
  safeParseJSON,
  safeValidateTypes,
} from '@ai-sdk/provider-utils';
import { InvalidToolInputError } from '../error/invalid-tool-input-error';
import { NoSuchToolError } from '../error/no-such-tool-error';
import { ToolCallRepairError } from '../error/tool-call-repair-error';
import { DynamicToolCall, TypedToolCall } from './tool-call';
import { ToolCallRepairFunction } from './tool-call-repair-function';
import { ToolSet } from './tool-set';

/**
 * Parses and validates a tool call from a language model response.
 *
 * This function handles the complex process of converting raw tool call data
 * from a language model into a validated, type-safe tool call object:
 *
 * 1. Validates the tool exists in the provided tool set
 * 2. Parses the JSON input (handles empty strings and malformed JSON)
 * 3. Validates the input against the tool's schema
 * 4. Attempts to repair invalid tool calls using the repair function (if provided)
 * 5. Handles special cases like dynamic tools and provider-executed tools
 *
 * If parsing or validation fails and cannot be repaired, returns a tool call
 * object marked as invalid rather than throwing, allowing the system to handle
 * errors gracefully and provide feedback to the model.
 *
 * @param toolCall - The raw tool call from the language model.
 * @param tools - The set of available tools with their schemas.
 * @param repairToolCall - Optional function to repair invalid tool calls.
 * @param system - The system message, used for repair context.
 * @param messages - The conversation messages, used for repair context.
 * @returns A promise resolving to a typed tool call object. If validation fails
 *          and cannot be repaired, returns a tool call marked as invalid.
 *
 * @example
 * ```typescript
 * const toolCall = await parseToolCall({
 *   toolCall: {
 *     toolName: 'search',
 *     toolCallId: '123',
 *     input: '{"query": "AI SDK"}'
 *   },
 *   tools: {
 *     search: {
 *       inputSchema: z.object({ query: z.string() })
 *     }
 *   },
 *   repairToolCall: undefined,
 *   system: 'You are a helpful assistant',
 *   messages: []
 * });
 *
 * if (toolCall.invalid) {
 *   console.error('Invalid tool call:', toolCall.error);
 * }
 * ```
 */
export async function parseToolCall<TOOLS extends ToolSet>({
  toolCall,
  tools,
  repairToolCall,
  system,
  messages,
}: {
  toolCall: LanguageModelV3ToolCall;
  tools: TOOLS | undefined;
  repairToolCall: ToolCallRepairFunction<TOOLS> | undefined;
  system: string | undefined;
  messages: ModelMessage[];
}): Promise<TypedToolCall<TOOLS>> {
  try {
    if (tools == null) {
      // provider-executed dynamic tools are not part of our list of tools:
      if (toolCall.providerExecuted && toolCall.dynamic) {
        return await parseProviderExecutedDynamicToolCall(toolCall);
      }

      throw new NoSuchToolError({ toolName: toolCall.toolName });
    }

    try {
      return await doParseToolCall({ toolCall, tools });
    } catch (error) {
      if (
        repairToolCall == null ||
        !(
          NoSuchToolError.isInstance(error) ||
          InvalidToolInputError.isInstance(error)
        )
      ) {
        throw error;
      }

      let repairedToolCall: LanguageModelV3ToolCall | null = null;

      try {
        repairedToolCall = await repairToolCall({
          toolCall,
          tools,
          inputSchema: async ({ toolName }) => {
            const { inputSchema } = tools[toolName];
            return await asSchema(inputSchema).jsonSchema;
          },
          system,
          messages,
          error,
        });
      } catch (repairError) {
        throw new ToolCallRepairError({
          cause: repairError,
          originalError: error,
        });
      }

      // no repaired tool call returned
      if (repairedToolCall == null) {
        throw error;
      }

      return await doParseToolCall({ toolCall: repairedToolCall, tools });
    }
  } catch (error) {
    // use parsed input when possible
    const parsedInput = await safeParseJSON({ text: toolCall.input });
    const input = parsedInput.success ? parsedInput.value : toolCall.input;

    // TODO AI SDK 6: special invalid tool call parts
    return {
      type: 'tool-call',
      toolCallId: toolCall.toolCallId,
      toolName: toolCall.toolName,
      input,
      dynamic: true,
      invalid: true,
      error,
      title: tools?.[toolCall.toolName]?.title,
    };
  }
}

/**
 * Parses a dynamic tool call that was executed by the provider.
 *
 * Provider-executed tools are tools that the language model provider executes
 * on their infrastructure (e.g., web search, code interpreter). This function
 * validates that the tool call input is valid JSON.
 *
 * @param toolCall - The provider-executed tool call to parse.
 * @returns A promise resolving to a dynamic tool call object.
 * @throws {InvalidToolInputError} If the input is not valid JSON.
 */
async function parseProviderExecutedDynamicToolCall(
  toolCall: LanguageModelV3ToolCall,
): Promise<DynamicToolCall> {
  const parseResult =
    toolCall.input.trim() === ''
      ? { success: true as const, value: {} }
      : await safeParseJSON({ text: toolCall.input });

  if (parseResult.success === false) {
    throw new InvalidToolInputError({
      toolName: toolCall.toolName,
      toolInput: toolCall.input,
      cause: parseResult.error,
    });
  }

  return {
    type: 'tool-call',
    toolCallId: toolCall.toolCallId,
    toolName: toolCall.toolName,
    input: parseResult.value,
    providerExecuted: true,
    dynamic: true,
    providerMetadata: toolCall.providerMetadata,
  };
}

/**
 * Internal function to parse and validate a tool call against the tool set.
 *
 * This performs the core validation logic:
 * 1. Checks if the tool exists in the tool set
 * 2. Parses the JSON input (with special handling for empty strings)
 * 3. Validates the input against the tool's schema
 * 4. Returns a typed tool call object with proper metadata
 *
 * @param toolCall - The raw tool call to parse.
 * @param tools - The tool set to validate against.
 * @returns A promise resolving to a validated typed tool call.
 * @throws {NoSuchToolError} If the tool doesn't exist in the tool set.
 * @throws {InvalidToolInputError} If the input fails schema validation.
 */
async function doParseToolCall<TOOLS extends ToolSet>({
  toolCall,
  tools,
}: {
  toolCall: LanguageModelV3ToolCall;
  tools: TOOLS;
}): Promise<TypedToolCall<TOOLS>> {
  const toolName = toolCall.toolName as keyof TOOLS & string;

  const tool = tools[toolName];

  if (tool == null) {
    // provider-executed dynamic tools are not part of our list of tools:
    if (toolCall.providerExecuted && toolCall.dynamic) {
      return await parseProviderExecutedDynamicToolCall(toolCall);
    }

    throw new NoSuchToolError({
      toolName: toolCall.toolName,
      availableTools: Object.keys(tools),
    });
  }

  const schema = asSchema(tool.inputSchema);

  // when the tool call has no arguments, we try passing an empty object to the schema
  // (many LLMs generate empty strings for tool calls with no arguments)
  const parseResult =
    toolCall.input.trim() === ''
      ? await safeValidateTypes({ value: {}, schema })
      : await safeParseJSON({ text: toolCall.input, schema });

  if (parseResult.success === false) {
    throw new InvalidToolInputError({
      toolName,
      toolInput: toolCall.input,
      cause: parseResult.error,
    });
  }

  return tool.type === 'dynamic'
    ? {
        type: 'tool-call',
        toolCallId: toolCall.toolCallId,
        toolName: toolCall.toolName,
        input: parseResult.value,
        providerExecuted: toolCall.providerExecuted,
        providerMetadata: toolCall.providerMetadata,
        dynamic: true,
        title: tool.title,
      }
    : {
        type: 'tool-call',
        toolCallId: toolCall.toolCallId,
        toolName,
        input: parseResult.value,
        providerExecuted: toolCall.providerExecuted,
        providerMetadata: toolCall.providerMetadata,
        title: tool.title,
      };
}
