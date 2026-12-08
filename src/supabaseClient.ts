import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vynbpeddmgtzyamurhku.supabase.co';
const supabaseAnonKey = 'sb_publishable_R1g7IYtsPPY0xb6tcYoJng_anJF7K3T';


export const supabase = createClient(supabaseUrl, supabaseAnonKey);
