import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Sale, VerificationType } from '@/types';

interface VerifyInput {
  saleId: string;
  type: VerificationType;
}

interface ToastInfo {
  text: string;
  amount: number;
}

export function useVerify(userId: string | undefined) {
  const queryClient = useQueryClient();
  const [toastInfo, setToastInfo] = useState<ToastInfo | null>(null);

  const mutation = useMutation({
    mutationFn: async ({ saleId, type }: VerifyInput) => {
      if (!userId) throw new Error('Not authenticated');
      const points = type === 'soldout' ? 50 : 10;

      const { data, error } = await supabase
        .from('verifications')
        .insert({ sale_id: saleId, user_id: userId, type, points })
        .select()
        .single();
      if (error) throw error;

      await supabase.rpc('increment_points', { user_id: userId, amount: points });

      return { ...data, points };
    },

    onMutate: async ({ saleId, type }) => {
      await queryClient.cancelQueries({ queryKey: ['sales'] });
      const previousSales = queryClient.getQueriesData({ queryKey: ['sales'] });

      if (type === 'soldout') {
        queryClient.setQueriesData({ queryKey: ['sales'] }, (old: Sale[] | undefined) =>
          old?.map(s => s.id === saleId ? { ...s, status: 'soldout' } : s)
        );
      }

      return { previousSales };
    },

    onSuccess: ({ points }, { type }) => {
      setToastInfo({
        text: type === 'soldout' ? '품절 제보 감사합니다!' : '현장 확인 감사합니다!',
        amount: points,
      });
      setTimeout(() => setToastInfo(null), 3500);
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },

    onError: (_err, _vars, context) => {
      if (context?.previousSales) {
        context.previousSales.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
      setToastInfo({ text: '오류가 발생했습니다', amount: 0 });
      setTimeout(() => setToastInfo(null), 3000);
    },
  });

  return { ...mutation, toastInfo };
}
