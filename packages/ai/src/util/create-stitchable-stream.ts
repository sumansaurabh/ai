import { createResolvablePromise } from './create-resolvable-promise';

/**
 * Creates a stitchable stream that sequentially concatenates multiple input streams.
 *
 * A stitchable stream allows you to dynamically add multiple ReadableStreams
 * that will be processed one at a time in the order they're added. This is
 * useful for scenarios like:
 * - Streaming responses from multiple API calls sequentially
 * - Concatenating streaming data from different sources
 * - Building compound streams without buffering all data in memory
 *
 * The outer stream processes each inner stream completely before moving to
 * the next one. If an inner stream errors, all streams are terminated.
 *
 * @template T - The type of values emitted by the streams.
 * @returns An object containing:
 *   - `stream`: The ReadableStream that outputs all stitched data
 *   - `addStream`: Function to add a new inner stream to process
 *   - `close`: Function to gracefully close after processing remaining streams
 *   - `terminate`: Function to immediately close and cancel all streams
 *
 * @example
 * ```typescript
 * const { stream, addStream, close } = createStitchableStream<string>();
 *
 * // Add multiple streams to be processed sequentially
 * addStream(firstApiResponse.body);
 * addStream(secondApiResponse.body);
 * addStream(thirdApiResponse.body);
 *
 * // Signal that no more streams will be added
 * close();
 *
 * // Consume the stitched stream
 * for await (const chunk of stream) {
 *   console.log(chunk);
 * }
 * ```
 */
export function createStitchableStream<T>(): {
  stream: ReadableStream<T>;
  addStream: (innerStream: ReadableStream<T>) => void;
  close: () => void;
  terminate: () => void;
} {
  let innerStreamReaders: ReadableStreamDefaultReader<T>[] = [];
  let controller: ReadableStreamDefaultController<T> | null = null;
  let isClosed = false;
  let waitForNewStream = createResolvablePromise<void>();

  /**
   * Immediately terminates all streams and closes the outer stream.
   * Cancels all pending inner stream readers.
   */
  const terminate = () => {
    isClosed = true;
    waitForNewStream.resolve();

    innerStreamReaders.forEach(reader => reader.cancel());
    innerStreamReaders = [];
    controller?.close();
  };

  /**
   * Processes pull requests from the outer stream's consumer.
   * Handles reading from inner streams sequentially and managing stream lifecycle.
   */
  const processPull = async () => {
    // Case 1: Outer stream is closed and no more inner streams
    if (isClosed && innerStreamReaders.length === 0) {
      controller?.close();
      return;
    }

    // Case 2: No inner streams available, but outer stream is open
    // wait for a new inner stream to be added or the outer stream to close
    if (innerStreamReaders.length === 0) {
      waitForNewStream = createResolvablePromise<void>();
      await waitForNewStream.promise;
      return processPull();
    }

    try {
      const { value, done } = await innerStreamReaders[0].read();

      if (done) {
        // Case 3: Current inner stream is done
        innerStreamReaders.shift(); // Remove the finished stream

        if (innerStreamReaders.length === 0 && isClosed) {
          // when closed and no more inner streams, stop pulling
          controller?.close();
        } else {
          // continue pulling from the next stream
          await processPull();
        }
      } else {
        // Case 4: Current inner stream returns an item
        controller?.enqueue(value);
      }
    } catch (error) {
      // Case 5: Current inner stream throws an error
      controller?.error(error);
      innerStreamReaders.shift(); // Remove the errored stream
      terminate(); // we have errored, terminate all streams
    }
  };

  return {
    stream: new ReadableStream<T>({
      start(controllerParam) {
        controller = controllerParam;
      },
      pull: processPull,
      async cancel() {
        for (const reader of innerStreamReaders) {
          await reader.cancel();
        }
        innerStreamReaders = [];
        isClosed = true;
      },
    }),
    /**
     * Adds a new inner stream to be processed sequentially.
     *
     * @param innerStream - The ReadableStream to add to the processing queue.
     * @throws {Error} If called after the outer stream has been closed.
     */
    addStream: (innerStream: ReadableStream<T>) => {
      if (isClosed) {
        throw new Error('Cannot add inner stream: outer stream is closed');
      }

      innerStreamReaders.push(innerStream.getReader());
      waitForNewStream.resolve();
    },

    /**
     * Gracefully close the outer stream. This will let the inner streams
     * finish processing and then close the outer stream.
     */
    close: () => {
      isClosed = true;
      waitForNewStream.resolve();

      if (innerStreamReaders.length === 0) {
        controller?.close();
      }
    },

    /**
     * Immediately close the outer stream. This will cancel all inner streams
     * and close the outer stream.
     */
    terminate,
  };
}
