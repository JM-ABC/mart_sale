import { describe, it, expect, vi } from 'vitest';

// Supabase mock
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { id: 'u1' }, error: null }),
    auth: {
      signInWithIdToken: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
  },
}));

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
