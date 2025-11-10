import { executeTool, ModelMessage } from '@ai-sdk/provider-utils';
import { Tracer } from '@opentelemetry/api';
import { assembleOperationName } from '../telemetry/assemble-operation-name';
import { recordErrorOnSpan, recordSpan } from '../telemetry/record-span';
import { selectTelemetryAttributes } from '../telemetry/select-telemetry-attributes';
import { TelemetrySettings } from '../telemetry/telemetry-settings';
import { TypedToolCall } from './tool-call';
import { ToolOutput } from './tool-output';
import { ToolSet } from './tool-set';
import { TypedToolResult } from './tool-result';
import { TypedToolError } from './tool-error';

/**
 * Executes a tool call from a language model with telemetry and error handling.
 *
 * This function handles the complete lifecycle of a tool execution:
 * 1. Validates the tool exists and has an execute function
 * 2. Records telemetry data for observability
 * 3. Executes the tool with the provided input and options
 * 4. Handles streaming preliminary results (if supported)
 * 5. Returns the final result or error
 *
 * Tool execution is wrapped in OpenTelemetry spans for tracing and monitoring.
 * Errors during execution are caught and returned as TypedToolError objects
 * rather than being thrown, allowing graceful error handling in agents.
 *
 * @param toolCall - The tool call to execute, including the tool name, call ID, and input.
 * @param tools - The set of available tools that can be executed.
 * @param tracer - OpenTelemetry tracer for recording execution spans.
 * @param telemetry - Telemetry settings for controlling what data is recorded.
 * @param messages - The conversation messages leading up to this tool call.
 * @param abortSignal - Signal to abort the tool execution if needed.
 * @param experimental_context - Experimental context object passed to the tool.
 * @param onPreliminaryToolResult - Optional callback for handling preliminary streaming results.
 * @returns A promise resolving to the tool result, tool error, or undefined if the tool doesn't exist.
 *
 * @example
 * ```typescript
 * const result = await executeToolCall({
 *   toolCall: { toolName: 'search', toolCallId: '123', input: { query: 'AI' } },
 *   tools: { search: { execute: async (input) => ({ results: [...] }) } },
 *   tracer,
 *   telemetry,
 *   messages: [],
 *   abortSignal: undefined,
 *   experimental_context: undefined
 * });
 *
 * if (result?.type === 'tool-error') {
 *   console.error('Tool execution failed:', result.error);
 * }
 * ```
 */
export async function executeToolCall<TOOLS extends ToolSet>({
  toolCall,
  tools,
  tracer,
  telemetry,
  messages,
  abortSignal,
  experimental_context,
  onPreliminaryToolResult,
}: {
  toolCall: TypedToolCall<TOOLS>;
  tools: TOOLS | undefined;
  tracer: Tracer;
  telemetry: TelemetrySettings | undefined;
  messages: ModelMessage[];
  abortSignal: AbortSignal | undefined;
  experimental_context: unknown;
  onPreliminaryToolResult?: (result: TypedToolResult<TOOLS>) => void;
}): Promise<ToolOutput<TOOLS> | undefined> {
  const { toolName, toolCallId, input } = toolCall;
  const tool = tools?.[toolName];

  if (tool?.execute == null) {
    return undefined;
  }

  return recordSpan({
    name: 'ai.toolCall',
    attributes: selectTelemetryAttributes({
      telemetry,
      attributes: {
        ...assembleOperationName({
          operationId: 'ai.toolCall',
          telemetry,
        }),
        'ai.toolCall.name': toolName,
        'ai.toolCall.id': toolCallId,
        'ai.toolCall.args': {
          output: () => JSON.stringify(input),
        },
      },
    }),
    tracer,
    fn: async span => {
      let output: unknown;

      try {
        const stream = executeTool({
          execute: tool.execute!.bind(tool),
          input,
          options: {
            toolCallId,
            messages,
            abortSignal,
            experimental_context,
          },
        });

        for await (const part of stream) {
          if (part.type === 'preliminary') {
            onPreliminaryToolResult?.({
              ...toolCall,
              type: 'tool-result',
              output: part.output,
              preliminary: true,
            });
          } else {
            output = part.output;
          }
        }
      } catch (error) {
        recordErrorOnSpan(span, error);
        return {
          type: 'tool-error',
          toolCallId,
          toolName,
          input,
          error,
          dynamic: tool.type === 'dynamic',
        } as TypedToolError<TOOLS>;
      }

      try {
        span.setAttributes(
          await selectTelemetryAttributes({
            telemetry,
            attributes: {
              'ai.toolCall.result': {
                output: () => JSON.stringify(output),
              },
            },
          }),
        );
      } catch (ignored) {
        // JSON stringify might fail if the result is not serializable,
        // in which case we just ignore it. In the future we might want to
        // add an optional serialize method to the tool interface and warn
        // if the result is not serializable.
      }

      return {
        type: 'tool-result',
        toolCallId,
        toolName,
        input,
        output,
        dynamic: tool.type === 'dynamic',
      } as TypedToolResult<TOOLS>;
    },
  });
}
