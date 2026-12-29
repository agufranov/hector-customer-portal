import source from '../../materials/order.json';

export type PaymentStatus = 'unpaid' | 'checking' | 'paid';
export type ProcessingStatus = 'received' | 'selecting' | 'completed';
export type ScenarioId = 'original' | 'received' | 'checking' | 'paid' | 'completed';

type ItemBase = Readonly<{
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
}>;
export type MatchedItem = ItemBase &
  Readonly<{
    status: 'matched';
    supplierName: string;
    supplierSku: string;
    unitPriceKopecks: number;
    lineTotalKopecks: number;
    shippingEta: string | null;
  }>;
export type UnresolvedItem = ItemBase &
  Readonly<{
    status: 'pending' | 'unavailable';
    supplierName: null;
    supplierSku: null;
    unitPriceKopecks: null;
    lineTotalKopecks: null;
    shippingEta: null;
  }>;
export type OrderItem = MatchedItem | UnresolvedItem;
export type Invoice = Readonly<{
  number: string;
  filename: string;
  url: string;
  itemIds: readonly number[];
  totalKopecks: number;
  paymentStatus: PaymentStatus;
}>;
export type Order = Readonly<{
  number: string;
  payer: Readonly<typeof source.payer>;
  items: readonly OrderItem[];
  invoice: Invoice | null;
  processingStatus: ProcessingStatus;
}>;

export const scenarios: ReadonlyArray<{ id: ScenarioId; label: string; description: string }> = [
  {
    id: 'original',
    label: 'Подобраны 9 из 10',
    description: 'Исходные данные задания. Счёт выставлен на девять подобранных позиций.',
  },
  {
    id: 'received',
    label: 'Заявка получена',
    description: 'Демо: подбор ещё не начался. Цены неизвестны, счёт не выставлен.',
  },
  {
    id: 'checking',
    label: 'Оплата проверяется',
    description: 'Демо: проверяем поступление оплаты по счёту. Десятая позиция всё ещё в подборе.',
  },
  {
    id: 'paid',
    label: 'Счёт оплачен',
    description: 'Демо: оплачены девять позиций из счёта. Подбор десятой продолжается.',
  },
  {
    id: 'completed',
    label: 'Подбор завершён',
    description: 'Демо: десятую позицию подобрать не удалось. Счёт на девять товаров оплачен.',
  },
];

export function isScenarioId(value: string | null): value is ScenarioId {
  return scenarios.some((scenario) => scenario.id === value);
}

export function sumKopecks(values: readonly number[]): number {
  return values.reduce((total, value) => {
    if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(total + value)) {
      throw new Error('Суммы должны быть неотрицательными безопасными целыми числами копеек.');
    }
    return total + value;
  }, 0);
}

export function formatMoney(kopecks: number): string {
  if (!Number.isSafeInteger(kopecks) || kopecks < 0) throw new Error('Некорректная сумма.');
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
}

function parseSource(): Order {
  const items: OrderItem[] = source.items.map((item) => {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0)
      throw new Error('Некорректное количество.');
    const base = {
      id: item.id,
      clientName: item.clientName,
      quantity: item.quantity,
      unit: item.unit,
    };
    if (item.status === 'matched') {
      if (
        !item.supplierName ||
        !item.supplierSku ||
        item.unitPriceKopecks === null ||
        item.lineTotalKopecks === null
      ) {
        throw new Error('Подобранная позиция должна содержать товар и цену.');
      }
      sumKopecks([item.unitPriceKopecks, item.lineTotalKopecks]);
      if (item.quantity * item.unitPriceKopecks !== item.lineTotalKopecks)
        throw new Error('Сумма строки не совпадает.');
      return {
        ...base,
        status: 'matched',
        supplierName: item.supplierName,
        supplierSku: item.supplierSku,
        unitPriceKopecks: item.unitPriceKopecks,
        lineTotalKopecks: item.lineTotalKopecks,
        shippingEta: item.shippingEta,
      };
    }
    if (
      item.status !== 'pending' ||
      item.supplierName !== null ||
      item.unitPriceKopecks !== null ||
      item.lineTotalKopecks !== null
    ) {
      throw new Error('Необработанная позиция не должна иметь предложения или цены.');
    }
    return unresolved(base, 'pending');
  });
  const matched = items.filter((item): item is MatchedItem => item.status === 'matched');
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new Error('Повторяющиеся номера позиций.');
  if (
    sumKopecks(matched.map((item) => item.lineTotalKopecks)) !== source.totalKopecks ||
    matched.length !== source.processedCount ||
    items.length !== source.totalCount
  ) {
    throw new Error('Итоги исходных данных не совпадают с позициями.');
  }
  return {
    number: source.number,
    payer: source.payer,
    items,
    processingStatus: 'selecting',
    invoice: {
      number: source.invoice.number,
      filename: source.invoice.filename,
      url: source.invoice.url,
      itemIds: matched.map((item) => item.id),
      totalKopecks: source.totalKopecks,
      paymentStatus: 'unpaid',
    },
  };
}

function unresolved(item: ItemBase, status: UnresolvedItem['status']): UnresolvedItem {
  return {
    id: item.id,
    clientName: item.clientName,
    quantity: item.quantity,
    unit: item.unit,
    status,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  };
}

// Сценарий всегда строится заново: просмотр не меняет исходные данные или соседние сценарии.
export function getOrder(scenario: ScenarioId): Order {
  const original = parseSource();
  if (scenario === 'received') {
    return {
      ...original,
      processingStatus: 'received',
      invoice: null,
      items: original.items.map((item) => unresolved(item, 'pending')),
    };
  }
  if (scenario === 'original') return original;
  if (!original.invoice) throw new Error('В исходном сценарии должен быть счёт.');
  return {
    ...original,
    processingStatus: scenario === 'completed' ? 'completed' : 'selecting',
    invoice: { ...original.invoice, paymentStatus: scenario === 'checking' ? 'checking' : 'paid' },
    items:
      scenario === 'completed'
        ? original.items.map((item) =>
            item.status === 'pending' ? unresolved(item, 'unavailable') : item,
          )
        : original.items,
  };
}

export function getSummary(order: Order) {
  const matched = order.items.filter((item): item is MatchedItem => item.status === 'matched');
  return {
    total: order.items.length,
    matched: matched.length,
    pending: order.items.filter((item) => item.status === 'pending').length,
    unavailable: order.items.filter((item) => item.status === 'unavailable').length,
    pricedTotalKopecks: sumKopecks(matched.map((item) => item.lineTotalKopecks)),
  };
}

export function getNextStep(order: Order): { title: string; text: string } {
  if (!order.invoice)
    return {
      title: 'Пока ничего делать не нужно',
      text: 'Подбираем товары по вашей заявке. Здесь появятся предложения, цены и сроки отгрузки.',
    };
  switch (order.invoice.paymentStatus) {
    case 'unpaid':
      return {
        title: 'Проверьте товары и скачайте счёт',
        text: 'Подобранные позиции можно оплатить отдельно. Оставшийся товар в этот счёт не входит.',
      };
    case 'checking':
      return {
        title: 'Проверяем поступление оплаты',
        text: 'Повторно оплачивать счёт не нужно. После подтверждения начнётся подготовка товаров к отгрузке.',
      };
    case 'paid':
      return {
        title: 'Оплата получена',
        text:
          order.processingStatus === 'completed'
            ? 'Девять товаров готовятся к отгрузке. По десятой позиции предложения нет, она не оплачена.'
            : 'Девять товаров готовятся к отгрузке. Десятую позицию продолжаем подбирать, она не оплачена.',
      };
  }
}
