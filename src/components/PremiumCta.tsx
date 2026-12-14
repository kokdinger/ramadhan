import { useEffect, useState } from 'react';
import { fetchAppSettings } from '../lib/appSettings';
import { contactHref } from '../lib/premium';

/** Info premium + tombol hubungi admin (diatur admin di Pengaturan Aplikasi). */
export default function PremiumCta() {
  const [info, setInfo] = useState('');
  const [contact, setContact] = useState('');

  useEffect(() => {
    let active = true;
    void fetchAppSettings().then((s) => {
      if (!active || !s) return;
      setInfo(s.premium_info);
      setContact(s.admin_contact);
    });
    return () => {
      active = false;
    };
  }, []);

  const href = contactHref(contact);

  return (
    <div className="space-y-2 text-sm">
      {info && <p className="whitespace-pre-line">{info}</p>}
      <p className="opacity-70">
        Untuk berlangganan premium, hubungi admin. Setelah pembayaran, admin memberi Anda kode aktivasi.
      </p>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800">
          Hubungi admin
        </a>
      ) : contact ? (
        <p className="font-medium">Kontak admin: {contact}</p>
      ) : null}
    </div>
  );
}
