/** Offset for a drag past the first or last slide: the further it goes, the less it follows, like a rubber band. */
export function rubberBand(dx: number, width: number, c = 0.55): number {
  if (width <= 0) return 0;
  return Math.sign(dx) * (1 - 1 / ((Math.abs(dx) * c) / width + 1)) * width;
}

/** The slide to settle on after a drag: a long drag or a fast flick moves one slide, never past either end.
 * `dx` is the drag distance in px (negative = towards the next slide), `velocity` the release speed in px/ms. */
export function swipeTarget(index: number, dx: number, velocity: number, width: number, last: number): number {
  const flick = Math.abs(velocity) > 0.45;
  const far = Math.abs(dx) > width * 0.22;
  if (!flick && !far) return index;
  const step = -Math.sign(flick ? velocity : dx);
  return Math.min(last, Math.max(0, index + step));
}
