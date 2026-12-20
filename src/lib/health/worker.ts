import { readHealth, type SourceKind } from './read';
import { type HealthResult } from './collect';

/**
 * Reads the export off the main thread, so a large file never freezes the
 * page and Cancel can simply end the worker. It receives the file and sends
 * back progress and the reduced result; it has no network code at all.
 */

export type WorkerRequest = { file: Blob; kind: SourceKind };
export type WorkerReply =
  | { type: 'progress'; fraction: number }
  | { type: 'done'; result: HealthResult }
  | { type: 'error'; code: string; message: string };

// Typed by hand: pulling in the whole webworker lib would retype `Event` and friends for every page script.
interface WorkerScope {
  postMessage(message: WorkerReply): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
}
const scope = self as unknown as WorkerScope;
const post = (reply: WorkerReply) => scope.postMessage(reply);

scope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { file, kind } = event.data;
  try {
    const result = await readHealth(file, kind, { onProgress: (fraction) => post({ type: 'progress', fraction }) });
    post({ type: 'done', result });
  } catch (error) {
    const code = error instanceof RangeError ? 'too_many' : ((error as { code?: string }).code ?? 'failed');
    const message = error instanceof Error ? error.message : 'The file could not be read.';
    post({ type: 'error', code, message });
  }
};
