import { describe, expect, it } from 'vitest';
import { formatMoney, getNextStep, getOrder, getSummary, scenarios, sumKopecks } from './order';

describe('деньги и исходные данные', () => {
  it('сверяет 9 оценённых строк и фиксированный счёт на 13 178 600 копеек', () => {
    const order = getOrder('original');
    expect(getSummary(order)).toEqual({
      total: 10,
      matched: 9,
      pending: 1,
      unavailable: 0,
      pricedTotalKopecks: 13178600,
    });
    expect(order.invoice?.totalKopecks).toBe(13178600);
    expect(order.invoice?.itemIds).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(order.items[9]?.lineTotalKopecks).toBeNull();
  });
  it('считает копейки без ошибок дробной арифметики', () => {
    expect(sumKopecks([10, 20, 1])).toBe(31);
    expect(formatMoney(31).replace(/\s/g, ' ')).toBe('0,31 ₽');
    expect(formatMoney(13178600).replace(/\s/g, ' ')).toBe('131 786 ₽');
  });
  it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'отклоняет некорректную сумму %s',
    (value) => {
      expect(() => sumKopecks([value])).toThrow();
    },
  );
  it('отклоняет переполнение суммы', () =>
    expect(() => sumKopecks([Number.MAX_SAFE_INTEGER, 1])).toThrow());
});

describe('независимость обработки и оплаты', () => {
  it('после оплаты сохраняет неподобранный товар и не завершает обработку', () => {
    const order = getOrder('paid');
    expect(order.invoice?.paymentStatus).toBe('paid');
    expect(order.processingStatus).toBe('selecting');
    expect(getSummary(order).pending).toBe(1);
    expect(order.invoice?.itemIds).not.toContain(10);
  });
  it('не показывает цену или счёт до начала подбора', () => {
    const order = getOrder('received');
    expect(order.invoice).toBeNull();
    expect(order.items.every((item) => item.lineTotalKopecks === null)).toBe(true);
    expect(getNextStep(order).title).toBe('Пока ничего делать не нужно');
  });
  it('завершённый подбор допускает отсутствие предложения, но не скрывает позицию', () => {
    const order = getOrder('completed');
    expect(order.processingStatus).toBe('completed');
    expect(getSummary(order)).toMatchObject({ total: 10, matched: 9, pending: 0, unavailable: 1 });
    expect(order.items[9]?.status).toBe('unavailable');
  });
  it('переключение сценариев не меняет исходный счёт, товары или сроки', () => {
    const original = getOrder('original');
    for (const scenario of scenarios.filter((item) => item.id !== 'received')) {
      const order = getOrder(scenario.id);
      expect(order.invoice?.totalKopecks).toBe(original.invoice?.totalKopecks);
      expect(order.invoice?.itemIds).toEqual(original.invoice?.itemIds);
      expect(order.items.filter((item) => item.status === 'matched')).toEqual(
        original.items.filter((item) => item.status === 'matched'),
      );
    }
    expect(getOrder('original')).toEqual(original);
    expect(getOrder('original').invoice?.paymentStatus).toBe('unpaid');
  });
  it('во время проверки оплаты не просит повторный платёж', () => {
    expect(getNextStep(getOrder('checking')).text).toContain('Повторно оплачивать счёт не нужно');
  });
});
