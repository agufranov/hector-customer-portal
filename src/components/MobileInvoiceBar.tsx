import { useEffect, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { formatMoney } from '../domain/order';
import type { Invoice } from '../domain/order';

// На телефоне действие остаётся рядом после прокрутки основного блока счёта.
export function MobileInvoiceBar({ invoice }: { invoice: Invoice | null }) {
  const [pastInvoice, setPastInvoice] = useState(false);
  useEffect(() => {
    const card = document.getElementById('invoice-card');
    if (!card || !invoice) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPastInvoice(!!entry && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, [invoice?.number, !!invoice]);
  if (!invoice || !pastInvoice) return null;
  return (
    <div className="mobile-invoice-bar" aria-label="Быстрый доступ к счёту">
      <div>
        <span>Счёт на {invoice.itemIds.length} позиций</span>
        <strong>{formatMoney(invoice.totalKopecks)}</strong>
      </div>
      <a
        href={`${import.meta.env.BASE_URL}${invoice.url.replace(/^\/+/, '')}`}
        download={invoice.filename}
      >
        <ArrowDownToLine size={17} aria-hidden="true" /> Скачать PDF
      </a>
    </div>
  );
}
