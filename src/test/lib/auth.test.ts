import { describe, it, expect, vi } from 'vitest';

// SDK mock
vi.mock('@apps-in-toss/web-framework', () => ({
  getOperationalEnvironment: vi.fn(() => 'web'),
  appLogin: Object.assign(vi.fn(), { isSupported: vi.fn(() => false) }),
}));

import { signInWithToss } from '@/lib/auth';

describe('signInWithToss', () => {
  it('웹 환경에서 mock 유저를 반환한다', async () => {
    const user = await signInWithToss();
    expect(user).toMatchObject({
      id: expect.any(String),
      nickname: '테스트유저',
    });
  });
});
