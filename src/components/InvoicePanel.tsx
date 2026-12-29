import { FileText, ArrowDownToLine, Info, Clock3 } from 'lucide-react';
import { formatMoney, getNextStep } from '../domain/order';
import type { Order } from '../domain/order';
export const paymentLabels = {
  unpaid: 'Не оплачен',
  checking: 'Оплата проверяется',
  paid: 'Оплачен',
} as const;

export function InvoicePanel({ order }: { order: Order }) {
  const invoice = order.invoice;
  const next = getNextStep(order);
  return (
    <aside className="invoice-sidebar" aria-label="Счёт и следующие действия">
      <section id="invoice-card" className="invoice-card" aria-labelledby="invoice-title">
        <div className="invoice-header">
          <span className="document-icon">
            <FileText size={20} aria-hidden="true" />
          </span>
          <h2 id="invoice-title">Счёт на оплату</h2>
        </div>
        {invoice ? (
          <>
            <p className="invoice-number">№ {invoice.number}</p>
            <div className={`payment-status ${invoice.paymentStatus}`}>
              <span className="status-dot" />
              {paymentLabels[invoice.paymentStatus]}
            </div>
            <p className="invoice-amount">{formatMoney(invoice.totalKopecks)}</p>
            <p className="invoice-scope">За {invoice.itemIds.length} подобранных позиций</p>
            <div className="invoice-breakdown">
              <span>Товары</span>
              <strong>{formatMoney(invoice.totalKopecks)}</strong>
            </div>
            <p className="tax-note">Дополнительный НДС не начисляется</p>
            <a
              className="download-button"
              href={`${import.meta.env.BASE_URL}${invoice.url.replace(/^\/+/, '')}`}
              download={invoice.filename}
            >
              <ArrowDownToLine size={18} aria-hidden="true" /> Скачать счёт <span>PDF</span>
            </a>
            <p className="training-note">Учебный счёт. Не для реальной оплаты.</p>
            {invoice.paymentStatus !== 'unpaid' && (
              <p className="original-invoice-note">
                В PDF указан статус на момент выставления. Текущий статус оплаты показан выше.
              </p>
            )}
            <div className="invoice-exclusion">
              <Info size={16} aria-hidden="true" />
              <p>
                {order.processingStatus === 'completed'
                  ? 'Позиция 10 не подобрана и не включена в счёт.'
                  : 'Позиция 10 пока не входит в счёт. Её стоимость согласуем отдельно.'}
              </p>
            </div>
          </>
        ) : (
          <div className="invoice-empty">
            <p className="empty-title">Счёт ещё не готов</p>
            <p>Он появится, когда подберём товары и определим их стоимость.</p>
            <span className="empty-document">
              <Clock3 size={15} aria-hidden="true" /> Ожидаем результаты подбора
            </span>
          </div>
        )}
      </section>
      <section className="next-step" aria-labelledby="next-title">
        <span className="eyebrow" id="next-title">
          Что дальше
        </span>
        <h3>{next.title}</h3>
        <p>{next.text}</p>
        {invoice && (
          <p className="shipping-explanation">
            Сроки отгрузки указаны у каждого товара. Отсчёт начинается после оплаты.
          </p>
        )}
      </section>
    </aside>
  );
}
