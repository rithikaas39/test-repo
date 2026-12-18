import { expect, test } from 'playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('AC-1 REG-01 starts with an empty expense history and zero total', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Expense tracker' })).toBeVisible();
  await expect(page.locator('#total')).toHaveText('$0.00');
  await expect(page.getByText('0 expenses shown')).toBeVisible();
  await expect(page.getByText('No expenses yet. Add one to start your journal.')).toBeVisible();
});

test('AC-2 REG-02 requires amount, category, and date before adding an expense', async ({ page }) => {
  const amount = page.getByLabel('Amount (USD)');
  const category = page.locator('#category');
  const date = page.getByLabel('Date');

  await expect(amount).toHaveAttribute('required', '');
  await expect(category).toHaveAttribute('required', '');
  await expect(date).toHaveAttribute('required', '');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await expect(page.locator('#records')).toBeHidden();
  await expect(page.locator('#total')).toHaveText('$0.00');
});

test('AC-3 REG-03 creates an expense and updates total, category summary, and browser storage', async ({ page }) => {
  await page.getByLabel('Amount (USD)').fill('12.34');
  await page.locator('#category').selectOption('Groceries');
  await page.getByLabel('Date').fill('2025-03-14');
  await page.getByLabel('Note').fill('Weekly groceries');
  await page.getByRole('button', { name: 'Add expense' }).click();

  await expect(page.getByText('Weekly groceries')).toBeVisible();
  await expect(page.locator('#total')).toHaveText('$12.34');
  await expect(page.getByText('1 expense shown')).toBeVisible();
  await expect(page.locator('#chart')).toContainText('Groceries');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('daybook.expenses.v1') ?? '[]')))
    .toEqual([{ cents: 1234, category: 'Groceries', date: '2025-03-14', note: 'Weekly groceries' }]);
});

test('AC-4 REG-04 filters expenses by month and category and clear restores all expenses', async ({ page }) => {
  for (const expense of [
    { amount: '10.00', category: 'Food & drink', date: '2025-03-14', note: 'Lunch' },
    { amount: '20.00', category: 'Transport', date: '2025-04-02', note: 'Bus pass' },
    { amount: '5.00', category: 'Food & drink', date: '2025-04-08', note: 'Coffee' },
  ]) {
    await page.getByLabel('Amount (USD)').fill(expense.amount);
    await page.locator('#category').selectOption(expense.category);
    await page.getByLabel('Date').fill(expense.date);
    await page.getByLabel('Note').fill(expense.note);
    await page.getByRole('button', { name: 'Add expense' }).click();
  }

  await page.getByLabel('Month').selectOption('2025-04');
  await page.locator('#category-filter').selectOption('Food & drink');
  await expect(page.locator('#total')).toHaveText('$5.00');
  await expect(page.getByText('Coffee')).toBeVisible();
  await expect(page.getByText('Bus pass')).toBeHidden();
  await expect(page.getByText('Lunch')).toBeHidden();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('#total')).toHaveText('$35.00');
  await expect(page.getByText('3 expenses shown')).toBeVisible();
  await expect(page.getByText('Lunch')).toBeVisible();
  await expect(page.getByText('Bus pass')).toBeVisible();
});

test('AC-5 REG-05 deletes the selected expense and deletion persists after reload', async ({ page }) => {
  await page.getByLabel('Amount (USD)').fill('8.50');
  await page.locator('#category').selectOption('Transport');
  await page.getByLabel('Date').fill('2025-03-14');
  await page.getByLabel('Note').fill('Train');
  await page.getByRole('button', { name: 'Add expense' }).click();

  await page.getByRole('button', { name: 'Delete Transport expense, $8.50, Mar 14, 2025' }).click();
  await expect(page.locator('#total')).toHaveText('$0.00');
  await expect(page.getByText('No expenses yet. Add one to start your journal.')).toBeVisible();
  await page.reload();
  await expect(page.locator('#total')).toHaveText('$0.00');
});

test('AC-6 REG-06 rejects malformed saved expense data without replacing it', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daybook.expenses.v1', JSON.stringify([{ cents: -1, category: 'Other', date: '2025-03-14', note: 'invalid' }]));
  });
  await page.reload();

  await expect(page.getByRole('alert')).toHaveText('Saved expenses could not be loaded. Reload or allow browser storage before adding expenses.');
  await page.getByLabel('Amount (USD)').fill('1.00');
  await page.locator('#category').selectOption('Other');
  await page.getByLabel('Date').fill('2025-03-14');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await expect(page.locator('#total')).toHaveText('$0.00');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('daybook.expenses.v1')))
    .toBe(JSON.stringify([{ cents: -1, category: 'Other', date: '2025-03-14', note: 'invalid' }]));
});
