export function Spinner({ label = "Loading", decorative = false }: { label?: string; decorative?: boolean }) {
  return <span role={decorative ? undefined : "status"} aria-label={decorative ? undefined : label}
    aria-hidden={decorative || undefined} className="inline-flex items-center gap-2 text-sm text-muted">
    <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
    {!decorative && <span>{label}</span>}
  </span>;
}
