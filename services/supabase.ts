import { createClient } from '@supabase/supabase-js';

// Read env vars from Vite
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // In dev we may not set env vars; that's ok, but warn in console so devs notice
  // The app will still run but requests will fail until valid credentials are provided.
  console.warn('[supabase] SUPABASE_URL or SUPABASE_ANON_KEY not provided; supabase requests will fail until configured');
}

// Create a singleton supabase client instance
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  // Recommended: enable realtime and set fetch to default
  realtime: { params: { eventsPerSecond: 10 } },
});

export default supabase;
