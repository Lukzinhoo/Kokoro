(function () {
  let saved = null;
  try {
    saved = localStorage.getItem('kokoro-theme');
  } catch {}
  const light =
    saved === 'light' ||
    (saved !== 'dark' && matchMedia('(prefers-color-scheme: light)').matches);
  if (light) document.documentElement.className = 'light';
})();
