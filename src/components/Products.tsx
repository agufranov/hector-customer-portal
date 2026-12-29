import { ArrowDown, Clock3, Info, CheckCheck } from 'lucide-react';
import { formatMoney, getSummary } from '../domain/order';
import type { Order, OrderItem } from '../domain/order';

function ProductRow({ item }: { item: OrderItem }) {
  const matched = item.status === 'matched';
  return (
    <tr
      id={`item-${item.id}`}
      tabIndex={matched ? undefined : -1}
      className={matched ? '' : 'unresolved-row'}
    >
      <td className="row-number">
        <span>{String(item.id).padStart(2, '0')}</span>
      </td>
      <td className="product-cell">
        <div className="requested-product">
          <span className="field-label">Ваша заявка</span>
          <span>{item.clientName}</span>
        </div>
        {matched ? (
          <div className="offered-product">
            <span className="offer-arrow">
              <ArrowDown size={13} aria-hidden="true" />
            </span>
            <div>
              <span className="field-label">Предлагаем</span>
              <span className="supplier-name">{item.supplierName}</span>
              <span className="sku">Арт. {item.supplierSku}</span>
            </div>
          </div>
        ) : (
          <div className="unresolved-message">
            <span className={`item-state ${item.status}`}>
              {item.status === 'pending' ? (
                <Clock3 size={14} aria-hidden="true" />
              ) : (
                <Info size={14} aria-hidden="true" />
              )}
              {item.status === 'pending' ? 'Ожидает подбора' : 'Не удалось подобрать'}
            </span>
            <span>
              {item.status === 'pending'
                ? 'Цена и срок появятся после подбора'
                : 'Подходящего предложения пока нет'}
            </span>
          </div>
        )}
      </td>
      <td className="quantity-cell" data-label="Количество">
        <span>
          {item.quantity} <span className="unit">{item.unit}</span>
        </span>
      </td>
      <td className="price-cell" data-label="Цена за ед.">
        {matched ? (
          formatMoney(item.unitPriceKopecks)
        ) : (
          <span className="unknown-value">
            {item.status === 'pending' ? 'Уточняется' : 'Нет цены'}
          </span>
        )}
      </td>
      <td className="total-cell" data-label="Сумма">
        {matched ? (
          <strong>{formatMoney(item.lineTotalKopecks)}</strong>
        ) : (
          <span className="unknown-value">Не в счёте</span>
        )}
      </td>
      <td className="shipping-cell" data-label="Отгрузка после оплаты">
        {matched && item.shippingEta ? (
          <>
            <span className="shipping-time">
              {item.shippingEta
                .replace(' рабочих дня после оплаты', ' раб. дня')
                .replace(' рабочих дней после оплаты', ' раб. дней')
                .replaceAll('-', '–')}
            </span>
            <span className="shipping-condition">после оплаты</span>
          </>
        ) : (
          <span className="unknown-value">
            {item.status === 'pending' ? 'Уточняется' : 'Нет предложения'}
          </span>
        )}
      </td>
    </tr>
  );
}

export function Products({ order }: { order: Order }) {
  const summary = getSummary(order);
  return (
    <section className="products" aria-labelledby="products-title">
      <div className="section-heading">
        <div>
          <h2 id="products-title">
            Товары по заявке <span className="count">{summary.total}</span>
          </h2>
          <p>Ваши позиции и подобранные товары поставщиков</p>
        </div>
        {summary.matched > 0 && (
          <span className="matched-count">
            <CheckCheck size={16} aria-hidden="true" /> {summary.matched} подобрано
          </span>
        )}
      </div>
      <table className="product-table">
        <caption className="sr-only">
          Сопоставление товаров заявки и предложений поставщиков. Все цены в рублях. Сроки отгрузки
          отсчитываются после оплаты.
        </caption>
        <colgroup>
          <col className="col-index" />
          <col className="col-product" />
          <col className="col-quantity" />
          <col className="col-price" />
          <col className="col-total" />
          <col className="col-shipping" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Наименование</th>
            <th scope="col" className="numeric">
              Кол-во
            </th>
            <th scope="col" className="numeric">
              Цена / ед.
            </th>
            <th scope="col" className="numeric">
              Сумма
            </th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <ProductRow item={item} key={item.id} />
          ))}
        </tbody>
      </table>
      {summary.matched > 0 ? (
        <div className="table-total">
          <div>
            <strong>Итого за подобранные товары</strong>
            <span>
              {summary.pending > 0
                ? 'Одна позиция ещё в подборе. Полная стоимость заявки пока не определена.'
                : 'Одна позиция без предложения. Она не входит в итог.'}
            </span>
          </div>
          <strong className="total-amount">{formatMoney(summary.pricedTotalKopecks)}</strong>
        </div>
      ) : (
        <div className="table-total">
          <div>
            <strong>Стоимость пока не определена</strong>
            <span>Цены появятся по мере подбора товаров.</span>
          </div>
        </div>
      )}
    </section>
  );
}
