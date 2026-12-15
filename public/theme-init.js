(function () {
  try {
    var saved = localStorage.getItem('mta-theme');
    var theme = saved === 'dark' || saved === 'light' ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = saved === 'dark' || saved === 'light' ? saved : 'light dark';
  } catch (e) {}
})();
