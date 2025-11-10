import { Job } from './job';

/**
 * Executes asynchronous jobs sequentially in the order they are submitted.
 *
 * This class maintains a queue of jobs and ensures they are executed one at a time,
 * preventing race conditions and maintaining execution order. Each job waits for
 * the previous job to complete before starting.
 *
 * Useful for operations that must be performed sequentially, such as:
 * - Sequential writes to a resource
 * - Operations with ordering dependencies
 * - Rate-limited API calls
 * - State mutations that must happen in order
 *
 * @example
 * ```typescript
 * const executor = new SerialJobExecutor();
 *
 * // These jobs will execute sequentially, even though submitted simultaneously
 * await Promise.all([
 *   executor.run(async () => { await operation1(); }),
 *   executor.run(async () => { await operation2(); }),
 *   executor.run(async () => { await operation3(); })
 * ]);
 * // Execution order is guaranteed: operation1 -> operation2 -> operation3
 * ```
 */
export class SerialJobExecutor {
  /**
   * Internal queue storing jobs waiting to be executed.
   */
  private queue: Array<Job> = [];

  /**
   * Flag indicating whether the executor is currently processing jobs.
   * Prevents concurrent queue processing.
   */
  private isProcessing = false;

  /**
   * Processes all jobs in the queue sequentially.
   *
   * This method ensures only one queue processing loop runs at a time.
   * Jobs are executed in FIFO order, and each job must complete before
   * the next one begins.
   */
  private async processQueue() {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    while (this.queue.length > 0) {
      await this.queue[0]();
      this.queue.shift();
    }

    this.isProcessing = false;
  }

  /**
   * Submits a job for sequential execution and waits for it to complete.
   *
   * The job is added to the queue and will be executed after all previously
   * submitted jobs have completed. The returned promise resolves when the job
   * finishes successfully, or rejects if the job throws an error.
   *
   * If a job throws an error, subsequent jobs in the queue will still be executed.
   *
   * @param job - The asynchronous job to execute.
   * @returns A promise that resolves when the job completes successfully,
   *          or rejects with the error thrown by the job.
   *
   * @example
   * ```typescript
   * const executor = new SerialJobExecutor();
   *
   * try {
   *   await executor.run(async () => {
   *     await fetchData();
   *     await processData();
   *   });
   *   console.log('Job completed');
   * } catch (error) {
   *   console.error('Job failed:', error);
   * }
   * ```
   */
  async run(job: Job): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.queue.push(async () => {
        try {
          await job();
          resolve();
        } catch (error) {
          reject(error);
        }
      });

      void this.processQueue();
    });
  }
}
