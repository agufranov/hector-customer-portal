import { Check } from 'lucide-react';
import { getSummary } from '../domain/order';
import type { Order } from '../domain/order';

export function Progress({ order }: { order: Order }) {
  const summary = getSummary(order);
  const current =
    order.processingStatus === 'received' ? 0 : order.processingStatus === 'selecting' ? 1 : 2;
  const steps = [
    { label: 'Заявка получена', detail: `${summary.total} позиций в заявке` },
    {
      label: 'Подбор товаров',
      detail: current === 0 ? 'Следующий этап' : `Подобрано ${summary.matched} из ${summary.total}`,
    },
    {
      label: 'Подбор завершён',
      detail: current === 2 ? 'По всем позициям есть ответ' : 'Ответ по каждой позиции',
    },
  ];
  return (
    <ol className="progress" aria-label="Этапы обработки заявки">
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={index < current ? 'done' : index === current ? 'current' : 'future'}
          aria-current={index === current ? 'step' : undefined}
        >
          <span className="step-marker">
            {index < current || (current === 2 && index === 2) ? (
              <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              index + 1
            )}
          </span>
          <div>
            <span className="step-title">{step.label}</span>
            <span className="step-detail">{step.detail}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
