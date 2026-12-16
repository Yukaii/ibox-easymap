export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** The system share sheet where there is one, else copies the link. */
export async function shareOrCopy(data: { title: string; text?: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Not allowed here (e.g. some in-app browsers): fall back to copying
    }
  }
  try {
    await navigator.clipboard.writeText(data.url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
