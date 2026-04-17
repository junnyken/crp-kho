/**
 * Supabase Client
 * Initializes and exports a singleton Supabase client instance.
 *
 * Usage:
 *   import supabase from './supabaseClient.js';
 *   // or
 *   import { supabase } from './supabaseClient.js';
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '⚠️ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Copy .env.example to .env and fill in your Supabase credentials.'
  );
}

// Ensure URL is a valid HTTPS Supabase URL
const safeUrl = supabaseUrl.startsWith('http')
  ? supabaseUrl
  : `https://${supabaseUrl}.supabase.co`;

export const supabase = createClient(safeUrl, supabaseKey);
export default supabase;
