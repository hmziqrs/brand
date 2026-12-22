type Milliseconds = number;

export const RETRY_DELAYS: readonly Milliseconds[] = [500, 2000];

export async function retried<Result>(
  run: () => Promise<Result>,
  delays: readonly Milliseconds[] = RETRY_DELAYS,
  canRetry: (error: unknown) => boolean = () => true,
): Promise<Result> {
  for (const delay of delays) {
    try {
      return await run();
    } catch (error) {
      if (!canRetry(error)) throw error;
      await new Promise((done) => setTimeout(done, delay));
    }
  }
  return run();
}

export type Failure = { what: string; reason: string };
export type Attempt<Result> = { done: Result; failed?: undefined } | { done?: undefined; failed: Failure };

export async function attempt<Result>(
  what: string,
  run: () => Promise<Result>,
  delays?: readonly Milliseconds[],
): Promise<Attempt<Result>> {
  try {
    return { done: await retried(run, delays) };
  } catch (error) {
    return { failed: { what, reason: error instanceof Error ? error.message : String(error) } };
  }
}
