import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Sale, VerificationType } from '@/types';

interface VerifyInput {
  saleId: string;
  type: VerificationType;
}

export function useVerify() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ saleId, type }: VerifyInput) => {
      const { data, error } = await supabase
        .from('verifications')
        .insert({ sale_id: saleId, type })
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    onMutate: async ({ saleId, type }) => {
      await queryClient.cancelQueries({ queryKey: ['sales'] });
      const previousSales = queryClient.getQueriesData({ queryKey: ['sales'] });

      if (type === 'soldout') {
        queryClient.setQueriesData({ queryKey: ['sales'] }, (old: unknown) =>
          Array.isArray(old) ? old.map((s: Sale) => s.id === saleId ? { ...s, status: 'soldout' } : s) : old
        );
      }

      return { previousSales };
    },

    onError: (_err, _vars, context) => {
      if (context?.previousSales) {
        context.previousSales.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
    },
  });

  return mutation;
}
