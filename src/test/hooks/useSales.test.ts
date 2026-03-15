import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useSales } from '@/hooks/useSales';

const mockSales = [
  { id: '1', item_name: '특란 30구', price: 4500, status: 'active', neighborhood: '망월동' },
];

describe('useSales', () => {
  it('동네 세일 목록을 반환한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.order.mockResolvedValue({ data: mockSales, error: null });

    const { result } = renderHook(() => useSales('망월동'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.data).toEqual(mockSales));
  });

  it('동네가 없으면 데이터가 undefined다', () => {
    const { result } = renderHook(() => useSales(undefined), { wrapper: createWrapper() });
    expect(result.current.data).toBeUndefined();
  });
});
