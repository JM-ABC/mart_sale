import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useVerify } from '@/hooks/useVerify';

describe('useVerify', () => {
  it('품절 검증 시 mutation이 성공한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: { id: 'v1' }, error: null });

    const { result } = renderHook(() => useVerify(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.mutateAsync({ saleId: 'sale-1', type: 'soldout' });
    });

    expect(result.current.isSuccess).toBe(true);
  });
});
