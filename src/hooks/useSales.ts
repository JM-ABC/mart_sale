import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Sale } from '@/types';

export function useSales(neighborhood: string | null | undefined) {
  return useQuery({
    queryKey: ['sales', neighborhood],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select()
        .eq('neighborhood', neighborhood!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Sale[];
    },
    enabled: !!neighborhood,
  });
}
