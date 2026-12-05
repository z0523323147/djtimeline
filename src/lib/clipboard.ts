/** `host` must be an open modal dialog when copying from one: content outside it cannot be selected. */
export async function copyTitle(text: string, host: HTMLElement = document.body) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
  } catch { /* The fallback also works when clipboard permission is denied. */ }
  const active = document.activeElement as HTMLElement | null;
  const input = document.createElement('textarea');
  input.value = text;
  input.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  host.append(input); input.select();
  try { if (!document.execCommand('copy')) throw new Error('Copy unavailable'); }
  finally { input.remove(); active?.focus(); }
}
