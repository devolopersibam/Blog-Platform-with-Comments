/**
 * Disables right-click context menu and DevTools keyboard shortcuts in production mode
 * without interrupting or blocking the site if DevTools is already open.
 */
export function initProductionUiGuard(): void {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname;
  const isLocal =
    import.meta.env.DEV ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local');

  if (isLocal) return;

  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    // Block F12, Ctrl/Cmd+Shift+I/J/C, and Ctrl/Cmd+U
    if (
      e.key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
      (ctrlOrMeta && key === 'U')
    ) {
      e.preventDefault();
    }
  });
}
