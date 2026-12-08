import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vynbpeddmgtzyamurhku.supabase.co/rest/v1/';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5bmJwZWRkbWd0enlhbXVyaGt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MzQwMTIsImV4cCI6MjExMjMxMDAxMn0.iNKK5KWJ7cqeO9okgpqtNBw2J5o9DO2tQdU97kcuA6w';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
