
import { test, expect } from '@playwright/test';

test('Login API should return user data', async ({ request }) => {

  const response = await request.post(
    'http://127.0.0.1:3001/api/auth/login',
    {
      data: {
        email: 'student@wasla.local',
        password: 'WaslaDemo2026!'
      }
    }
  );

  expect(response.status()).toBe(200);

  const data = await response.json();

  expect(data.user.email).toBe('student@wasla.local');

  expect(data.user.role).toBe('student');

  expect(data.workspace).toBeDefined();

});
