/**
 * Saves a file the page made, without it leaving the device: a blob URL,
 * a click on a temporary link, and the URL released right after.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // Safari starts the download asynchronously; revoking in the same tick
  // can cancel it.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Whether the system share sheet can take this file (iOS Safari can). */
export function canShareFile(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

export async function shareFile(file: File, title: string): Promise<'shared' | 'cancelled'> {
  try {
    await navigator.share({ files: [file], title });
    return 'shared';
  } catch (error) {
    // AbortError is the person closing the sheet, which is not a failure.
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    throw error;
  }
}
