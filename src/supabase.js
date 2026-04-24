import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

export async function loadRoom(code) {
  const { data, error } = await supabase
    .from('rooms')
    .select('data')
    .eq('code', code)
    .single()
  if (error || !data) return null
  return data.data
}

export async function saveRoom(code, roomData) {
  const { error } = await supabase
    .from('rooms')
    .upsert({ code, data: roomData, updated_at: new Date().toISOString() })
  if (error) console.error('saveRoom error:', error)
}
