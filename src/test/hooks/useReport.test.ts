import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useReport } from '@/hooks/useReport';

describe('useReport', () => {
  it('세일 정보를 제출하면 sale id를 반환한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: { id: 'sale-new' }, error: null });

    const { result } = renderHook(() => useReport('user-1', '망월동'), { wrapper: createWrapper() });

    await act(async () => {
      const res = await result.current.mutateAsync({
        mart_name: '우리동네 홈마트',
        item_name: '특란 30구',
        price: 4500,
        end_date: '오늘 마감',
        is_urgent: true,
      });
      expect(res.id).toBe('sale-new');
    });
  });
});
