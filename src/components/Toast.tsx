/** One short message, announced politely. The owner places it (App's notice stack under the top bar). */
export function Toast({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" className="flex max-w-full justify-center">
      {message && (
        <p className="m-0 rounded-full bg-fg px-4 py-2 text-center text-sm font-medium text-canvas shadow-lg motion-safe:animate-[toast-in_200ms_ease-out]">
          {message}
        </p>
      )}
    </div>
  );
}
