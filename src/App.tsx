import { MobileInvoiceBar } from './components/MobileInvoiceBar';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, CheckCheck, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { formatMoney, getOrder, getSummary, isScenarioId, scenarios } from './domain/order';
import type { ScenarioId } from './domain/order';
import { DemoPanel } from './components/DemoPanel';
import { Progress } from './components/Progress';
import { InvoicePanel, paymentLabels } from './components/InvoicePanel';
import { Products } from './components/Products';
import { Payer } from './components/Payer';

function readScenario(): ScenarioId {
  const value = new URLSearchParams(window.location.search).get('scenario');
  return isScenarioId(value) ? value : 'original';
}

export function App() {
  const [scenario, setScenario] = useState<ScenarioId>(readScenario);
  useEffect(() => {
    const handlePopState = () => setScenario(readScenario());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  function changeScenario(value: ScenarioId) {
    const url = new URL(window.location.href);
    if (value === 'original') url.searchParams.delete('scenario');
    else url.searchParams.set('scenario', value);
    window.history.pushState(null, '', url);
    setScenario(value);
  }
  const order = getOrder(scenario);
  const summary = getSummary(order);
  const title =
    order.processingStatus === 'received'
      ? 'Заявка принята в работу'
      : order.processingStatus === 'completed'
        ? 'Подбор товаров завершён'
        : `Подобрали ${summary.matched} из ${summary.total} позиций`;
  function goToPending(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const row = document.getElementById('item-10');
    row?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'center',
    });
    row?.focus({ preventScroll: true });
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к заявке
      </a>
      <div className="demo-bar">
        <div className="page-width demo-inner">
          <span>
            <span className="demo-indicator" />
            Учебный кабинет<span className="demo-desktop"> · Все данные вымышлены</span>
          </span>
          <DemoPanel scenario={scenario} onChange={changeScenario} />
        </div>
      </div>
      <header className="site-header">
        <div className="page-width header-inner">
          <div className="brand" aria-label="Гектор">
            <span className="brand-symbol" aria-hidden="true" />
            <span>
              гектор<span className="brand-dot">.</span>
            </span>
          </div>
          <span className="header-divider" />
          <span className="header-caption">Кабинет покупателя</span>
          <div className="account">
            <span className="account-monogram" aria-hidden="true">
              УП
            </span>
            <span>Учебный покупатель</span>
          </div>
        </div>
      </header>
      <main id="main" className="page-width" tabIndex={-1}>
        <div className="breadcrumb">
          <span>Кабинет покупателя</span>
          <ChevronRight size={12} aria-hidden="true" />
          <span>Заявка № {order.number}</span>
        </div>
        <div className="page-title">
          <div>
            <span className="eyebrow">Заявка на поставку</span>
            <h1>Заявка № {order.number}</h1>
          </div>
          <span className={`processing-badge ${order.processingStatus}`}>
            <span className="status-dot" />
            {order.processingStatus === 'received'
              ? 'Получена'
              : order.processingStatus === 'completed'
                ? 'Подбор завершён'
                : 'В подборе'}
          </span>
        </div>
        {scenario !== 'original' && (
          <div className="scenario-notice">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>
              Демо-сценарий: {scenarios.find((item) => item.id === scenario)?.label.toLowerCase()}
            </span>
            <button onClick={() => changeScenario('original')}>
              К исходным данным <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="workspace">
          <div className="order-overview">
            <Progress order={order} />
            <section className="status-summary" aria-labelledby="status-title">
              <div className="summary-icon">
                {order.processingStatus === 'completed' ? (
                  <CheckCheck size={24} aria-hidden="true" />
                ) : (
                  <span className="selection-mark" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </div>
              <div>
                <h2 id="status-title">{title}</h2>
                <p>
                  {order.processingStatus === 'received'
                    ? 'Проверим вашу заявку и подберём предложения поставщиков.'
                    : order.processingStatus === 'completed'
                      ? 'Девять товаров подобраны. Для тройника DN160/110 45° предложения нет.'
                      : 'Тройник DN160/110 45° ещё подбираем. В текущий счёт он не включён.'}
                </p>
                {summary.pending === 1 && (
                  <a className="pending-link" href="#item-10" onClick={goToPending}>
                    Посмотреть позицию в подборе <ArrowDown size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </section>
          </div>
          <InvoicePanel order={order} />
          <div className="order-content">
            <Products order={order} />
            <Payer order={order} />
          </div>
        </div>
        <div className="sr-only" role="status" aria-live="polite">
          {title}.{' '}
          {order.invoice
            ? `Счёт: ${paymentLabels[order.invoice.paymentStatus]}. ${formatMoney(order.invoice.totalKopecks)}.`
            : 'Счёт ещё не выставлен.'}
        </div>
      </main>
      <MobileInvoiceBar invoice={order.invoice} />
      <footer className="page-width site-footer">
        <span>Гектор · Кабинет покупателя</span>
        <span>Учебный прототип. Не для реальных платежей.</span>
      </footer>
    </>
  );
}
