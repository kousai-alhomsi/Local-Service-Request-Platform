
import { test, expect } from '@playwright/test';

test('Student should log in through the UI', async ({ page }) => {
  // فتح صفحة التطبيق
  await page.goto('http://127.0.0.1:5173');

  // التأكد من ظهور صفحة تسجيل الدخول
  await expect(
    page.getByRole('heading', { name: 'سجّل الدخول إلى حسابك' })
  ).toBeVisible();

  // إدخال بيانات الحساب التجريبي
  await page.locator('#authEmail').fill('student@wasla.local');
  await page.locator('#authPassword').fill('WaslaDemo2026!');

  // الضغط على زر تسجيل الدخول
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();

  // التأكد من ظهور لوحة تحكم الطالب
  await expect(
    page.getByRole('heading', { name: /أهلاً/ })
  ).toBeVisible();
});
