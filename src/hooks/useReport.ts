import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { ReportFormData, Sale } from '@/types';

export function useReport(neighborhood: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (form: ReportFormData) => {
      if (!neighborhood) throw new Error('동네를 먼저 설정해주세요');

      let image_url: string | null = null;

      if (form.image_file) {
        try {
          const ext = form.image_file.name.split('.').pop();
          const path = `anon/${Date.now()}.${ext}`;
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
          neighborhood,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Sale;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
  });
}
