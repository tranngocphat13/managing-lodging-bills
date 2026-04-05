import { createClient } from '@/lib/supabase/client'

export type Settings = {
  id: string
  brand_name: string
  address: string
  phone: string
  website: string
  logo_url: string | null
  updated_at: string
}

const supabase = createClient()

export const settingsService = {
  async getSettings(): Promise<Settings | null> {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .single()
    
    if (error) {
      // 42P01: relation "public.settings" does not exist
      if (error.code === '42P01') {
        console.warn('Note: "settings" table not found. Please run the SQL migration script.')
      } else {
        console.error('Error fetching settings:', error.message || error)
      }
      return null
    }
    return data
  },

  async updateSettings(updates: Partial<Settings>) {
    const { data, error } = await supabase
      .from('settings')
      .upsert({
        ...updates,
        id: updates.id || undefined, // Supabase will generate if missing
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async uploadLogo(file: File) {
    const fileExt = file.name.split('.').pop()
    const fileName = `logo-${Math.random()}.${fileExt}`
    const filePath = `brand/${fileName}`

    // Ensure bucket exists or create it manually in Supabase dashboard
    const { data, error } = await supabase.storage
      .from('quanlynhatro')
      .upload(filePath, file)

    if (error) throw error

    const { data: { publicUrl } } = supabase.storage
      .from('quanlynhatro')
      .getPublicUrl(data.path)

    return publicUrl
  }
}
