// Same mark as public/favicon.svg (a map pin whose head is a parcel locker with its door
// open), inlined so the navbar doesn't wait on a request. public/logo.svg is the app icon.
export function Logo({ className = '', size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1BBABC" />
      <path d="M16 29.5C12.6 25.2 6.5 19.6 6.5 13a9.5 9.5 0 0 1 19 0c0 6.6-6.1 12.2-9.5 16.5z" fill="#fff" />
      <rect x="11.25" y="7.75" width="9.5" height="10.5" rx="1.4" fill="#0B4546" />
      <path d="M11.25 7.75l4.75-1.1v12.7l-4.75-1.1z" fill="#1BBABC" />
    </svg>
  );
}
