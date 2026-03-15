export type SaleStatus = 'active' | 'soldout';
export type VerificationType = 'available' | 'soldout';
export type AppEnv = 'web' | 'toss' | 'sandbox';

export interface User {
  id: string;
  nickname: string | null;
  points: number;
  neighborhood: string | null;
  created_at: string;
}

export interface Sale {
  id: string;
  mart_name: string;
  item_name: string;
  price: number;
  end_date: string;
  is_urgent: boolean;
  status: SaleStatus;
  image_url: string | null;
  reported_by: string;
  neighborhood: string;
  created_at: string;
}

export interface Verification {
  id: string;
  sale_id: string;
  user_id: string;
  type: VerificationType;
  points: number;
  created_at: string;
}

export interface ReportFormData {
  mart_name: string;
  item_name: string;
  price: number;
  end_date: string;
  is_urgent: boolean;
  image_file?: File;
}
