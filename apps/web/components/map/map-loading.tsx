// Covers the map until its first full render; the 3 MB imagery takes a few seconds.
export function MapLoading() {
  return (
    <div role="status" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-background-secondary-default">
      <span aria-hidden="true" className="font-aksara text-title-1-regular text-accent-gold motion-safe:animate-pulse">
        ᮊᮝᮤᮒ᮪
      </span>
      <span className="text-body-2-regular text-text-secondary">Memuat citra satelit...</span>
    </div>
  );
}
