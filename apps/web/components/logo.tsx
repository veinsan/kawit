export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className={`inline-flex items-baseline gap-2 ${tone === "dark" ? "text-text-white" : "text-accent-700"}`}>
      {/* Decorative aksara; the Latin name is what users read. */}
      <span aria-hidden="true" className="font-aksara text-title-1-regular text-accent-gold">
        ᮊᮝᮤᮒ᮪
      </span>
      <span className="text-title-1-semibold leading-none tracking-[-0.03em]">Kawit</span>
    </span>
  );
}
