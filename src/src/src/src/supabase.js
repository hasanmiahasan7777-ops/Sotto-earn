import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wlebqixqdiuepzgtdzzx.supabase.co';
const supabaseAnonKey = 'sb_publishable_S00Ms0YjZ8intNPetgfR_g_f51MulwJ';

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);
