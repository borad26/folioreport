import { Skeleton } from '@/components/skeleton'

export default function ClientDetailLoading() {
  return (
    <div className="max-w-4xl mx-auto">
      <Skeleton className="h-4 w-32 mb-6" />

      {/* Header card */}
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl p-6 mb-6">
        <div className="flex items-start gap-5">
          <Skeleton className="w-16 h-16 rounded-xl shrink-0" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-48" />
            <div className="flex flex-wrap gap-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 mb-8">
        <Skeleton className="h-11 w-40 rounded-xl" />
        <Skeleton className="h-11 w-52 rounded-xl" />
      </div>

      {/* Section */}
      <Skeleton className="h-6 w-32 mb-4" />
      <div className="bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl divide-y divide-[var(--color-border)] overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4 sm:px-6">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
