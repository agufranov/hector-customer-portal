import { ChevronDown } from 'lucide-react';
import type { Order } from '../domain/order';

export function Payer({ order }: { order: Order }) {
  return (
    <details className="payer">
      <summary>
        <div>
          <span className="eyebrow">Покупатель и плательщик</span>
          <h2>{order.payer.name}</h2>
        </div>
        <span className="payer-toggle">
          Реквизиты <ChevronDown size={16} aria-hidden="true" />
        </span>
      </summary>
      <div className="payer-content">
        <dl>
          <div>
            <dt>ИНН</dt>
            <dd>{order.payer.inn}</dd>
          </div>
          <div>
            <dt>КПП</dt>
            <dd>{order.payer.kpp}</dd>
          </div>
          <div>
            <dt>Адрес</dt>
            <dd>{order.payer.address}</dd>
          </div>
          <div>
            <dt>Электронная почта</dt>
            <dd>{order.payer.email}</dd>
          </div>
        </dl>
        <p>Вымышленные учебные реквизиты. Не для реальных платежей.</p>
      </div>
    </details>
  );
}
