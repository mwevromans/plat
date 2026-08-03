import { createClient } from '@supabase/supabase-js'
import { isNative } from './native'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase omgevingsvariabelen ontbreken. Stel VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY in.')
}

// In de native schil komt de magic link binnen als deep link i.p.v. als
// page-load: dan handelen we de code-uitwisseling zelf af (DeepLinkHandler),
// dus detectSessionInUrl uit + expliciet PKCE. In de browser laten we de
// supabase-js defaults staan zodat het web-gedrag ongewijzigd blijft.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  isNative
    ? {
        auth: {
          flowType: 'pkce',
          detectSessionInUrl: false,
          persistSession: true,
          autoRefreshToken: true,
        },
      }
    : undefined
)
