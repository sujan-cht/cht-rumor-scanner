export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-xl bg-[var(--bg-subtle)] lg:col-span-8" />
        <div className="h-72 animate-pulse rounded-xl bg-[var(--bg-subtle)] lg:col-span-4" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-56 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        <div className="h-56 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        <div className="h-56 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
