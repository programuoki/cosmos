// Browser observer APIs — modern JavaScript that replaces old scroll-event hacks.
//
// The old way to detect "is this element visible?" was to listen to scroll
// events and call getBoundingClientRect() on every pixel of scrolling. That
// runs on the main thread, hundreds of times a second, and janks the page.
//
// IntersectionObserver does the same job asynchronously, off the main thread,
// and only tells you when something ACTUALLY crosses the threshold.

/**
 * Fade elements in as they scroll into view.
 * Notice we UNOBSERVE after the first reveal — otherwise the observer keeps
 * firing forever for elements that will never change again.
 */
export function revealOnScroll(elements) {
  // Respect the user's motion preference — some people get motion sickness.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);   // job done — stop watching
        }
      });
    },
    {
      threshold: 0.1,             // fire when 10% of the element is visible
      rootMargin: '0px 0px -40px 0px',   // ...but 40px before it reaches the bottom
    }
  );

  elements.forEach(el => {
    el.classList.add('reveal');           // hidden for now (see style.css)...
    observer.observe(el);                 // ...until the observer adds .revealed
  });
  return observer;
}

/**
 * Infinite scroll: call `onReach` when a sentinel element scrolls into view.
 * This is how "load more" works on every modern feed.
 */
export function onReachEnd(sentinel, onReach) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) onReach();
    },
    { rootMargin: '200px' }      // start loading 200px BEFORE the user gets there
  );

  observer.observe(sentinel);
  return observer;
}
