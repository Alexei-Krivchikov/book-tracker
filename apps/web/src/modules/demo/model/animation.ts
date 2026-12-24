export const motionEasing = "cubic-bezier(.22,.75,.22,1)";

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function play(
  element: Element | null | undefined,
  frames: Keyframe[] | PropertyIndexedKeyframes,
  duration: number,
  delay = 0,
) {
  if (!element || prefersReducedMotion()) return undefined;
  if (typeof element.animate !== "function") return undefined;
  return element.animate(frames, {
    duration,
    delay,
    fill: "backwards",
    easing: motionEasing,
  });
}

export function finishMotionOnReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finish = () => {
    if (!query.matches) return;
    document
      .getAnimations()
      .filter((animation) => {
        const timing = animation.effect?.getTiming();
        return timing?.iterations !== Infinity;
      })
      .forEach((animation) => animation.finish());
  };
  query.addEventListener("change", finish);
  return () => query.removeEventListener("change", finish);
}
