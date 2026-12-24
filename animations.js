export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
export const MOTION_SCALE = 1.65;

export function motionTime(milliseconds) {
  return reducedMotion.matches ? 1 : Math.round(milliseconds * MOTION_SCALE);
}

export function teachingPause(milliseconds) {
  return reducedMotion.matches ? Math.max(1200, milliseconds) : Math.round(milliseconds * MOTION_SCALE);
}

export function restartAnimation(element, className) {
  element.classList.remove(className);
  requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add(className)));
}

export function play(element, keyframes, options) {
  element.getAnimations().forEach((animation) => animation.cancel());
  const requestedDuration = options?.duration ?? 900;
  const requestedDelay = options?.delay ?? 0;
  const animation = element.animate(keyframes, {
    easing: "ease-in-out",
    fill: "forwards",
    ...options,
    duration: motionTime(requestedDuration),
    delay: reducedMotion.matches ? 0 : Math.round(requestedDelay * MOTION_SCALE),
  });
  return animation;
}

export function horizontalFrames(element, container, start, end, reverse = false) {
  const containerRect = container.getBoundingClientRect();
  const startRect = start.getBoundingClientRect();
  const endRect = end.getBoundingClientRect();
  const width = element.getBoundingClientRect().width;
  const from = startRect.left + startRect.width / 2 - containerRect.left - width / 2;
  const to = endRect.left + endRect.width / 2 - containerRect.left - width / 2;
  const a = reverse ? to : from;
  const b = reverse ? from : to;
  return [
    { opacity: 0, transform: `translate3d(${a}px, -50%, 0)` },
    { opacity: 1, offset: .12, transform: `translate3d(${a}px, -50%, 0)` },
    { opacity: 1, offset: .86, transform: `translate3d(${b}px, -50%, 0)` },
    { opacity: 0, transform: `translate3d(${b}px, -50%, 0)` },
  ];
}

export function playAcross(token, { reverse = false, drop = false, delay = 0, duration = 850 } = {}) {
  const wire = token.parentElement;
  const distance = Math.max(0, wire.clientWidth - token.offsetWidth);
  const start = reverse ? distance : 0;
  const end = reverse ? 0 : distance;
  const finalX = drop ? start + (end - start) * .55 : end;
  const frames = drop ? [
    { opacity: 0, transform: `translate3d(${start}px, -50%, 0)` },
    { opacity: 1, offset: .1, transform: `translate3d(${start}px, -50%, 0)` },
    { opacity: 1, offset: .55, transform: `translate3d(${finalX}px, -50%, 0)` },
    { opacity: 1, offset: .82, backgroundColor: "#b43c32", transform: `translate3d(${finalX}px, 35%, 0) scale(.9)` },
    { opacity: 0, backgroundColor: "#b43c32", transform: `translate3d(${finalX}px, 35%, 0) scale(.9)` },
  ] : [
    { opacity: 0, transform: `translate3d(${start}px, -50%, 0)` },
    { opacity: 1, offset: .12, transform: `translate3d(${start}px, -50%, 0)` },
    { opacity: 1, offset: .88, transform: `translate3d(${finalX}px, -50%, 0)` },
    { opacity: 0, transform: `translate3d(${finalX}px, -50%, 0)` },
  ];
  return play(token, frames, {
    duration: reducedMotion.matches ? 1 : duration,
    delay: reducedMotion.matches ? 0 : delay,
  });
}
