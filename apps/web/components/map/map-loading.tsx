// Covers the map until its first full render; the 3 MB imagery takes a few seconds.
export function MapLoading() {
  return (
    <div role="status" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-sm bg-background">
      <span aria-hidden="true" className="font-aksara text-aksara text-accent-gold motion-safe:animate-pulse">
        ᮊᮝᮤᮒ᮪
      </span>
      <span className="text-small text-muted">Memuat citra satelit...</span>
    </div>
  );
}
