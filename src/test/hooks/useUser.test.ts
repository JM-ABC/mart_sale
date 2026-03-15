import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useUser } from '@/hooks/useUser';

describe('useUser', () => {
  it('유저 데이터를 반환한다', async () => {
    const mockUser = { id: 'u1', nickname: '철수', points: 100, neighborhood: '망월동' };
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: mockUser, error: null });

    const { result } = renderHook(() => useUser('u1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.data).toEqual(mockUser));
  });
});
