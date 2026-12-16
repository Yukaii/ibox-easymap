/** One short message at the top of the screen, announced politely. */
export function Toast({ message }: { message: string | null }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
      style={{ top: 'calc(var(--safe-top) + 4.25rem)' }}
    >
      {message && (
        <p className="m-0 rounded-full bg-fg px-4 py-2 text-sm font-medium text-canvas shadow-lg motion-safe:animate-[toast-in_200ms_ease-out]">
          {message}
        </p>
      )}
    </div>
  );
}
