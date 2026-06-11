/**
 * Skeleton placeholder block. Uses a subtle shimmer to signal loading without
 * being distracting. Compose these to mirror the shape of the content that's
 * loading in.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`rounded-lg bg-[var(--color-surface-overlay)] animate-pulse-glow ${className}`}
    />
  )
}
