export function Logo() {
  return (
    <span className="inline-flex items-baseline gap-sm text-primary">
      {/* Decorative aksara; the Latin name is what users read. */}
      <span aria-hidden="true" className="font-aksara text-aksara text-accent-gold">
        ᮊᮝᮤᮒ᮪
      </span>
      <span className="font-display text-h1 leading-none font-semibold tracking-[-0.03em]">Kawit</span>
    </span>
  );
}
