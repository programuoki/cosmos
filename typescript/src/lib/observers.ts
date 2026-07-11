/**
 * IntersectionObserver.
 *
 * The old way to answer "is this visible?" was a scroll listener calling
 * getBoundingClientRect() on every scroll event — main-thread work, hundreds
 * of times a second, causing jank. IntersectionObserver does it off-thread
 * and only tells you when something actually crosses the threshold.
 */

export function revealOnScroll(elements: HTMLElement[]): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach((el) => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target); // done — stop watching
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
  );

  elements.forEach((el) => observer.observe(el));
}
