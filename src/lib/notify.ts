export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function registerServiceWorker(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js');
  } catch {
    /* tanpa service worker, notifikasi memakai cara biasa */
  }
}

/** Android Chrome hanya mengizinkan notifikasi lewat service worker; desktop boleh langsung. */
export async function showNotification(title: string, body: string, tag: string): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, { body, tag });
        return;
      }
    }
    new Notification(title, { body, tag });
  } catch {
    /* abaikan */
  }
}
