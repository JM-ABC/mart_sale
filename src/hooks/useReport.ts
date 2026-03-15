import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { ReportFormData, Sale } from '@/types';

export function useReport(userId: string | undefined, neighborhood: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (form: ReportFormData) => {
      if (!userId || !neighborhood) throw new Error('Not authenticated');

      let image_url: string | null = null;

      if (form.image_file) {
        try {
          const ext = form.image_file.name.split('.').pop();
          const path = `${userId}/${Date.now()}.${ext}`;
          const { error } = await supabase.storage
            .from('sale-images')
            .upload(path, form.image_file);
          if (!error) {
            const { data } = supabase.storage.from('sale-images').getPublicUrl(path);
            image_url = data.publicUrl;
          }
        } catch {
          console.warn('Image upload failed, continuing without image');
        }
      }

      const { data, error } = await supabase
        .from('sales')
        .insert({
          mart_name: form.mart_name,
          item_name: form.item_name,
          price: form.price,
          end_date: form.end_date,
          is_urgent: form.is_urgent,
          image_url,
          reported_by: userId,
          neighborhood,
        })
        .select()
        .single();

      if (error) throw error;

      await supabase.rpc('increment_points', { user_id: userId, amount: 100 });

      return data as Sale;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
}
