import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://zbhhsqjfyrwraubzbmmh.supabase.co',
  'sb_publishable_CTBa8F7o2QRqMVluRNR3PA_bpzW_q12',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } }
)

export const BUNNY_LIBRARY = '849195'
