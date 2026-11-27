import { test, expect, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { createTestApplication, testPassword } from '../test-support/database.js';
let fixture: Awaited<ReturnType<typeof createTestApplication>>;
let web: ChildProcess;
const base = 'http://127.0.0.1:5187';
test.beforeAll(async () => {
  fixture = await createTestApplication(base);
  const address = await fixture.app.listen({ host: '127.0.0.1', port: 0 });
  web = spawn(
    process.execPath,
    [resolve('node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5187'],
    {
      cwd: resolve('apps/web'),
      env: { ...process.env, API_PROXY_TARGET: address },
      stdio: 'ignore',
    },
  );
  const deadline = Date.now() + 15000;
  let started = false;
  while (Date.now() < deadline) {
    if (web.exitCode !== null) throw new Error('Test web server failed to start.');
    try {
      if ((await fetch(base)).ok) {
        started = true;
        break;
      }
    } catch {
      /* wait for local server */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!started) throw new Error('Test web server did not become ready.');
  await mkdir('.local/qa', { recursive: true });
  await writeFile('.local/qa/fs-deny-check.txt', 'private-storage-probe');
});
test.afterAll(async () => {
  if (web && web.exitCode === null) {
    const exit = once(web, 'exit');
    web.kill('SIGTERM');
    const timer = setTimeout(() => web.kill('SIGKILL'), 3000);
    await exit;
    clearTimeout(timer);
  }
  await fixture?.close();
  await unlink('.local/qa/fs-deny-check.txt').catch(() => undefined);
});
async function login(page: Page, role: keyof typeof fixture.loginIds) {
  await page.goto(`${base}/login`);
  await expect(page.getByRole('heading', { name: 'Sign into your account' })).toBeVisible();
  await page.getByLabel('User ID', { exact: true }).fill(fixture.loginIds[role]);
  await page.getByLabel('Password', { exact: true }).fill(testPassword);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Stores', exact: true })).toBeVisible();
}
async function logout(page: Page) {
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign into your account' })).toBeVisible();
}
test('real MySQL login → users → store → visit → image → roles → logout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  expect(
    (await page.request.get(`${base}/@fs${resolve('.local/qa/fs-deny-check.txt')}`)).status(),
  ).toBe(403);
  await page.goto(base);
  await expect(page.getByRole('heading', { name: 'Sign into your account' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Login', exact: true })).toBeDisabled();
  await page.getByLabel('User ID', { exact: true }).focus();
  await page.getByLabel('Password', { exact: true }).focus();
  await expect(page.getByLabel('User ID', { exact: true })).toHaveAttribute(
    'title',
    'This field is required.',
  );
  await page.screenshot({ path: '.local/qa/login.png', fullPage: true });
  await login(page, 'admin');
  await expect(page.getByRole('button', { name: /Edit/ })).toBeDisabled();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.getByRole('button', { name: /New/ }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('User Id', { exact: true }).fill(fixture.prefix + 'created');
  await dialog.getByLabel('User Name', { exact: true }).fill('Created Manager');
  await dialog.getByLabel('User Level', { exact: true }).selectOption('SM');
  await dialog.getByLabel('Country', { exact: true }).fill('IN');
  await dialog.getByRole('button', { name: 'Select Reps', exact: true }).click();
  await dialog.getByRole('option', { name: 'Test Rep', exact: true }).click();
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Notification' })).toContainText(
    'User has been added successfully.',
  );
  await expect(page.getByText(fixture.prefix + 'created', { exact: true })).toBeVisible();
  await page.screenshot({ path: '.local/qa/users.png', fullPage: true });
  await page.getByRole('link', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: /New/ }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Store Number', { exact: true }).fill('000123');
  await dialog.getByLabel('Address', { exact: true }).fill('Test address');
  await dialog.getByLabel('City', { exact: true }).fill('Pune');
  await dialog.getByLabel('State Code', { exact: true }).fill('MH');
  await dialog.getByRole('button', { name: 'Select Users', exact: true }).click();
  await dialog.getByRole('option', { name: 'Test Rep', exact: true }).click();
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('000123', { exact: true })).toBeVisible();
  await page.getByText('000123', { exact: true }).click();
  await page.getByRole('button', { name: 'Collapse menu' }).click();
  await expect(page.getByRole('button', { name: 'Expand menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand menu' }).click();
  await page.screenshot({ path: '.local/qa/stores.png', fullPage: true });
  await page.getByRole('columnheader', { name: /Store Number/ }).hover();
  await page.getByRole('button', { name: 'Column controls: Store Number', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Columns', exact: true }).hover();
  await page.getByRole('checkbox', { name: 'State Code', exact: true }).uncheck();
  await expect(page.getByRole('columnheader', { name: /State Code/ })).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'State Code', exact: true }).check();
  await page.screenshot({ path: '.local/qa/store-columns.png', fullPage: true });
  await page.getByRole('heading', { name: 'Stores', exact: true }).click();

  await page.getByRole('button', { name: /Store Visits/ }).click();
  await expect(page.getByText('No data available.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /New/ }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Store', { exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Open calendar', exact: true }).click();
  const calendar = page.getByRole('dialog', { name: 'Visit Date calendar', exact: true });
  await expect(calendar.getByRole('button', { name: 'Next month', exact: true })).toBeDisabled();
  await page.screenshot({ path: '.local/qa/calendar.png', fullPage: true });
  await calendar.getByRole('button', { name: 'Today', exact: true }).click();
  await dialog.getByLabel('Visit Date', { exact: true }).fill('2020-01-01');
  await dialog.getByLabel('Contractor – In Stock?', { exact: true }).check();
  await dialog.getByLabel('Contractor – Price', { exact: true }).fill('12.30');
  await dialog.getByLabel('Life Proof', { exact: true }).fill('3.25');
  await dialog.getByLabel('Deck Boards', { exact: true }).selectOption('Broken');
  await dialog.getByLabel('Comments', { exact: true }).fill('Browser verified visit');
  await page.screenshot({ path: '.local/qa/add-visit.png', fullPage: true });
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Notification' })).toContainText(
    'Store visit Added successfully.',
  );
  const visitRow = page.getByRole('row').filter({ hasText: 'Browser verified visit' });
  await expect(visitRow).toBeVisible();
  await visitRow.click();
  await expect(page.getByRole('button', { name: /View Images/ })).toBeDisabled();
  await page.getByRole('button', { name: /Upload Images/ }).click();
  dialog = page.getByRole('dialog');
  const fixtureImages = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#e3edf5';
    context.fillRect(0, 0, 1024, 768);
    context.fillStyle = '#2374a7';
    context.fillRect(0, 0, 1024, 180);
    context.fillStyle = '#fff';
    context.font = '48px Arial';
    context.fillText('Visit image test', 50, 100);
    context.fillStyle = '#345';
    context.font = '28px Arial';
    context.fillText('Automated QA fixture', 50, 270);
    return {
      png: canvas.toDataURL('image/png').split(',')[1]!,
      jpeg: canvas.toDataURL('image/jpeg').split(',')[1]!,
    };
  });
  await dialog.getByLabel('Upload Image', { exact: true }).setInputFiles({
    name: 'one.png',
    mimeType: 'image/png',
    buffer: Buffer.from(fixtureImages.png, 'base64'),
  });
  await dialog.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Notification' })).toContainText(
    'Image added successfully.',
  );
  await page.getByRole('row').filter({ hasText: 'Browser verified visit' }).click();
  await page.getByRole('button', { name: /Upload Images/ }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Upload Image', { exact: true }).setInputFiles({
    name: 'two.jpeg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(fixtureImages.jpeg, 'base64'),
  });
  await dialog.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('row').filter({ hasText: 'Browser verified visit' }).click();
  await page.getByRole('button', { name: /View Images/ }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img')).toBeVisible();
  await expect
    .poll(() => dialog.getByRole('img').evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBe(1024);
  const firstImage = await dialog.getByRole('img').getAttribute('src');
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Confirmation', exact: true })
    .getByRole('button', { name: 'No', exact: true })
    .click();
  await expect(dialog.getByRole('img')).toHaveAttribute('src', firstImage!);
  await dialog.getByRole('button', { name: 'Next image', exact: true }).click();
  await expect(dialog.getByRole('img')).not.toHaveAttribute('src', firstImage!);
  await expect(dialog.getByRole('button', { name: 'Previous image', exact: true })).toBeVisible();
  await expect
    .poll(() => dialog.getByRole('img').evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBe(1024);
  await page.screenshot({ path: '.local/qa/images.png', fullPage: true });

  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Confirmation', exact: true })
    .getByRole('button', { name: 'Yes', exact: true })
    .click();
  await expect(page.getByRole('status', { name: 'Notification' })).toContainText(
    'Image has been deleted successfully.',
  );
  dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img')).toHaveAttribute('src', firstImage!);
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Confirmation', exact: true })
    .getByRole('button', { name: 'Yes', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('row').filter({ hasText: 'Browser verified visit' }).click();
  await page.getByRole('button', { name: /Edit/ }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Contractor – Price', { exact: true })).toHaveValue('12.30');
  await dialog.getByLabel('Comments', { exact: true }).fill('Updated browser visit');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Notification' })).toContainText(
    'Changes have been saved successfully.',
  );
  await page.screenshot({ path: '.local/qa/visits.png', fullPage: true });
  await logout(page);
  await login(page, 'manager');
  await expect(page.getByRole('link', { name: 'Users', exact: true })).toHaveCount(0);
  await page.getByText('000123', { exact: true }).click();
  await page.getByRole('button', { name: /Edit/ }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Select Users', exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await logout(page);
  await login(page, 'rep');
  await page.goto(`${base}/settings/users`);
  await expect(page.getByRole('heading', { name: 'Stores', exact: true })).toBeVisible();
  expect((await page.request.get(`${base}/api/v1/users`)).status()).toBe(403);
  await logout(page);
  expect(errors).toEqual([]);
});
