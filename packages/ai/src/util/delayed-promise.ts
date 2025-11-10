/**
 * A promise that is only constructed when first accessed.
 *
 * DelayedPromise solves a specific problem: avoiding unhandled promise rejections
 * when you need to resolve/reject a promise but aren't sure if anyone will
 * consume it.
 *
 * In standard promises, if you reject a promise before attaching a .catch()
 * handler, Node.js will emit an unhandled rejection warning. DelayedPromise
 * defers promise construction until someone actually accesses the promise,
 * ensuring handlers are attached before any rejection occurs.
 *
 * This is particularly useful in:
 * - Streaming scenarios where errors may occur before consumers attach
 * - Optional promise values that may or may not be accessed
 * - Background operations where promise consumption is conditional
 *
 * @template T - The type of value the promise will resolve to.
 *
 * @example
 * ```typescript
 * const delayed = new DelayedPromise<string>();
 *
 * // Reject before anyone accesses the promise (no unhandled rejection!)
 * delayed.reject(new Error('Something went wrong'));
 *
 * // Later, when someone accesses it, they get the rejection
 * try {
 *   await delayed.promise;
 * } catch (error) {
 *   console.error('Caught:', error);
 * }
 *
 * // Or with resolve
 * const delayed2 = new DelayedPromise<number>();
 * delayed2.resolve(42);
 * console.log(await delayed2.promise); // 42
 * ```
 */
export class DelayedPromise<T> {
  /**
   * Internal status tracking for the promise state and value/error.
   * Stores the resolution/rejection before the promise is constructed.
   */
  private status:
    | { type: 'pending' }
    | { type: 'resolved'; value: T }
    | { type: 'rejected'; error: unknown } = { type: 'pending' };

  /**
   * The underlying promise, constructed lazily on first access.
   */
  private _promise: Promise<T> | undefined;

  /**
   * Resolve function from the underlying promise.
   */
  private _resolve: undefined | ((value: T) => void) = undefined;

  /**
   * Reject function from the underlying promise.
   */
  private _reject: undefined | ((error: unknown) => void) = undefined;

  /**
   * Gets the underlying promise, constructing it on first access.
   *
   * If the promise has already been resolved or rejected before this
   * first access, it will immediately settle with that value/error.
   *
   * @returns The promise that will resolve or reject with the stored value.
   */
  get promise(): Promise<T> {
    if (this._promise) {
      return this._promise;
    }

    this._promise = new Promise<T>((resolve, reject) => {
      if (this.status.type === 'resolved') {
        resolve(this.status.value);
      } else if (this.status.type === 'rejected') {
        reject(this.status.error);
      }

      this._resolve = resolve;
      this._reject = reject;
    });

    return this._promise;
  }

  /**
   * Resolves the delayed promise with a value.
   *
   * If the promise has been accessed (constructed), it resolves immediately.
   * If not yet accessed, stores the value to be used when the promise is
   * first constructed.
   *
   * @param value - The value to resolve the promise with.
   */
  resolve(value: T): void {
    this.status = { type: 'resolved', value };

    if (this._promise) {
      this._resolve?.(value);
    }
  }

  /**
   * Rejects the delayed promise with an error.
   *
   * If the promise has been accessed (constructed), it rejects immediately.
   * If not yet accessed, stores the error to be used when the promise is
   * first constructed. This avoids unhandled promise rejections since the
   * rejection only occurs after a consumer has attached handlers.
   *
   * @param error - The error to reject the promise with.
   */
  reject(error: unknown): void {
    this.status = { type: 'rejected', error };

    if (this._promise) {
      this._reject?.(error);
    }
  }
}
