import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

export function useUser(userId: string | undefined) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('users')
        .select()
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data as User;
    },
    enabled: !!userId,
  });
}

export function useUpdateNeighborhood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, neighborhood }: { userId: string; neighborhood: string }) => {
      const { data, error } = await supabase
        .from('users')
        .update({ neighborhood })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as User;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['user', data.id], data);
    },
  });
}
