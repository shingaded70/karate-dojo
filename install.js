/* Keep the original URL and manifest id so existing installs retain their identity. */
(() => {
  let pending = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const renderInstall = () => {
    const button = document.getElementById('install-app');
    if (button) button.hidden = standalone();
  };
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    pending = e;
    renderInstall();
  });
  window.addEventListener('appinstalled', () => { pending = null; renderInstall(); });
  window.addEventListener('DOMContentLoaded', () => {
    renderInstall();
    const button = document.getElementById('install-app'), info = document.getElementById('install-info');
    button.addEventListener('click', async () => {
      if (standalone()) { renderInstall(); return; }
      if (!pending) {
        info.hidden = !info.hidden;
        return;
      }
      const prompt = pending; pending = null;
      try {
        await prompt.prompt();
        const result = await prompt.userChoice;
        if (result.outcome === 'accepted' && navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
      } catch (_) { info.hidden = false; }
    });
    matchMedia('(display-mode: standalone)').addEventListener?.('change', renderInstall);
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
