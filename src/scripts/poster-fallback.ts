const useFallback = (image: HTMLImageElement) => {
  const fallback = image.dataset.posterFallback;
  if (!fallback) return;
  // Do not retry if the fallback itself fails.
  delete image.dataset.posterFallback;
  image.removeAttribute('srcset');
  image.alt = '';
  image.style.objectPosition = '50% 50%';
  image.src = fallback;
};

// Image errors do not bubble; capture errors from both the initial and refreshed markup.
document.addEventListener(
  'error',
  (event) => {
    if (event.target instanceof HTMLImageElement) useFallback(event.target);
  },
  true
);

const checkImages = () => {
  for (const image of document.querySelectorAll<HTMLImageElement>('img[data-poster-fallback]')) {
    if (image.complete && !image.naturalWidth) useFallback(image);
  }
};
// An eager image may have failed before the module finished loading.
checkImages();
document.addEventListener('astro:page-load', checkImages);
