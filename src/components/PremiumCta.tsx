import { useEffect, useState } from 'react';
import { useSubscription } from '../hooks/useSubscription';
import { fetchAppSettings } from '../lib/appSettings';
import type { AppSettingsRow } from '../types/database';
import { webHref, contactHref } from '../lib/premium';

/**
 * Info premium + tautan pembelian langganan (diatur admin di Pengaturan Aplikasi).
 * Hubungi admin hanya untuk kendala/error, bukan untuk pembelian.
 */
export default function PremiumCta() {
  const sub = useSubscription();
  const [settings, setSettings] = useState<AppSettingsRow | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAppSettings().then((s) => {
      if (!active) return;
      setSettings(s);
    });
    return () => {
      active = false;
    };
  }, []);

  const buyHref = webHref(settings?.premium_url);
  const helpHref = contactHref(settings?.admin_contact ?? '');
  const info = settings?.premium_info ?? '';

  return (
    <div className="space-y-3 text-sm">
      {info && <p className="whitespace-pre-line">{info}</p>}

      {buyHref ? (
        <a
          href={buyHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800"
        >
          {sub.isPremium ? 'Perpanjang langganan' : 'Langganan premium'}
        </a>
      ) : (
        <p className="rounded-lg bg-zamrud-50 p-3 text-sm dark:bg-zamrud-950">
          Tautan pembelian langganan belum diatur admin. Sementara ini, hubungi admin untuk membeli kode aktivasi.
        </p>
      )}

      <p className="text-xs opacity-70">
        Setelah pembayaran di tautan di atas, Anda akan menerima kode aktivasi. Masukkan kode tersebut di kolom
        &quot;Kode aktivasi&quot; untuk mengaktifkan premium.
      </p>

      <p className="text-xs opacity-70">
        Pembelian hanya lewat tautan di atas. Hubungi admin{' '}
        {helpHref ? (
          <a href={helpHref} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            di sini
          </a>
        ) : (
          'lewat kontak yang tertera'
        )}{' '}
        hanya jika ada kendala atau error (mis. kode tidak diterima, masa aktif tidak bertambah).
      </p>
    </div>
  );
}
