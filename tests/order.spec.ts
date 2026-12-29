import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const scenarioIds = ['original', 'received', 'checking', 'paid', 'completed'] as const;

test('исходная заявка, переход к ожидающей позиции и реквизиты', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Заявка № 853933', exact: true })).toBeVisible();
  await expect(page.locator('.product-table tbody tr')).toHaveCount(10);
  await expect(page.locator('.invoice-amount')).toHaveText('131 786 ₽', { useInnerText: true });
  await page.getByRole('link', { name: 'Посмотреть позицию в подборе' }).click();
  await expect(page.locator('#item-10')).toBeFocused();
  await expect(page.locator('#item-10')).toContainText('Ожидает подбора');
  await expect(page.locator('#item-10')).not.toContainText('0 ₽');
  if ((page.viewportSize()?.width ?? 1440) <= 600) {
    await expect(page.getByRole('link', { name: 'Скачать PDF', exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('pending-mobile.png') });
  }
  await page.locator('.payer summary').click();
  await expect(page.locator('.payer-content')).toContainText('0000000000');
  await expect(page.locator('.payer-content')).toContainText('buyer@example.com');
  expect(errors).toEqual([]);
});

test('скачивается исходный PDF без подмены содержимого', async ({ page, request }) => {
  await page.goto('/');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Скачать счёт PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('invoice-demo.pdf');
  const path = await download.path();
  expect(path).not.toBeNull();
  const source = await readFile(new URL('../materials/invoice-demo.pdf', import.meta.url));
  expect(await readFile(path!)).toEqual(source);
  const response = await request.get('/materials/invoice-demo.pdf');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
});

test('сценарии переключаются, сохраняются в ссылке и поддерживают Назад', async ({ page }) => {
  await page.goto('/');
  await page.locator('.demo-panel summary').click();
  await page.getByLabel('Состояние заявки').selectOption('paid');
  await expect(page.locator('.payment-status')).toHaveText('Оплачен');
  await expect(page.locator('.processing-badge')).toHaveText('В подборе');
  await expect(page.locator('#item-10')).toContainText('Ожидает подбора');
  await expect(page).toHaveURL(/scenario=paid/);
  await page.reload();
  await expect(page.locator('.payment-status')).toHaveText('Оплачен');
  await page.locator('.demo-panel summary').click();
  await page.getByLabel('Состояние заявки').selectOption('received');
  await expect(page.getByRole('link', { name: 'Скачать счёт PDF' })).toHaveCount(0);
  await expect(page.getByText('Стоимость пока не определена', { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.payment-status')).toHaveText('Оплачен');
  await page.getByRole('button', { name: 'К исходным данным', exact: true }).click();
  await expect(page.locator('.payment-status')).toHaveText('Не оплачен');
});

for (const scenario of scenarioIds) {
  test(`${scenario}: доступность, отсутствие переполнения и визуальный снимок`, async ({
    page,
  }, testInfo) => {
    await page.goto(scenario === 'original' ? '/' : `/?scenario=${scenario}`);
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(overflow.document).toBeLessThanOrEqual(overflow.viewport);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`${scenario}.png`), fullPage: true });
    await page.screenshot({ path: testInfo.outputPath(`${scenario}-viewport.png`) });
  });
}

test('клавиатура и неизвестный сценарий', async ({ page }) => {
  await page.goto('/?scenario=unknown');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Перейти к заявке' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.locator('.payment-status')).toHaveText('Не оплачен');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('link', { name: 'Посмотреть позицию в подборе' }).click();
  await expect(page.locator('#item-10')).toBeFocused();
});
