/**
 * Represents an asynchronous job that performs work and returns a promise.
 *
 * A Job is a function that encapsulates asynchronous work to be executed,
 * typically used in job queues, task executors, and background processing
 * systems. The job takes no parameters and resolves when the work is complete.
 *
 * @example
 * ```typescript
 * const job: Job = async () => {
 *   await fetchData();
 *   await processData();
 * };
 *
 * // Execute the job
 * await job();
 * ```
 *
 * @see {@link SerialJobExecutor} for sequential job execution
 */
export type Job = () => Promise<void>;
