import { supabase } from '../supabase'
import {
  normalizeDateValue,
  normalizeNullableNumber,
  normalizeNullableString,
  pickAllowedFields,
} from '../utils/payload'

const RESELLER_COLUMNS = [
  'user_id',
  'full_name',
  'document_number',
  'address',
  'phone',
  'whatsapp',
  'social_media',
  'bank_details',
  'notes',
  'birth_date',
  'status',
  'discount_percentage',
] as const

function buildResellerPayload(reseller: Partial<Reseller>) {
  const payload = pickAllowedFields(reseller, RESELLER_COLUMNS)

  if ('birth_date' in payload) {
    payload.birth_date = normalizeDateValue(payload.birth_date)
  }
  if ('user_id' in payload) {
    payload.user_id = normalizeNullableString(payload.user_id)
  }
  if ('discount_percentage' in payload) {
    payload.discount_percentage = normalizeNullableNumber(payload.discount_percentage) ?? 0
  }
  if (payload.status === '') {
    delete payload.status
  }

  return payload
}

export type Reseller = {
  id: string
  user_id?: string | null
  full_name: string
  document_number?: string | null
  address?: string | null
  phone?: string | null
  whatsapp?: string | null
  social_media?: string | null
  bank_details?: string | null
  notes?: string | null
  birth_date?: string | null
  status: 'Ativo' | 'Inativo' | 'Suspenso'
  discount_percentage: number
  created_at?: string
  updated_at?: string
}

export async function getResellers() {
  const { data, error } = await supabase
    .from('resellers')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching resellers:', error)
    return []
  }
  return data as Reseller[]
}

export async function createReseller(reseller: Partial<Reseller>) {
  if (reseller.full_name && reseller.whatsapp) {
    const { data: existing } = await supabase
      .from('resellers')
      .select('id')
      .eq('full_name', reseller.full_name)
      .eq('whatsapp', reseller.whatsapp)
      .limit(1)

    if (existing && existing.length > 0) {
      throw new Error('Já existe um revendedor cadastrado com este mesmo nome e WhatsApp.')
    }
  }

  const payload = buildResellerPayload(reseller)

  const { data, error } = await supabase
    .from('resellers')
    .insert([payload])
    .select()

  if (error) {
    console.error('Error creating reseller:', error)
    throw error
  }
  return data[0] as Reseller
}

export async function updateReseller(id: string, reseller: Partial<Reseller>) {
  if (reseller.full_name && reseller.whatsapp) {
    const { data: existing } = await supabase
      .from('resellers')
      .select('id')
      .eq('full_name', reseller.full_name)
      .eq('whatsapp', reseller.whatsapp)
      .neq('id', id)
      .limit(1)

    if (existing && existing.length > 0) {
      throw new Error('Já existe outro revendedor cadastrado com este mesmo nome e WhatsApp.')
    }
  }

  const payload = buildResellerPayload(reseller)

  const { data, error } = await supabase
    .from('resellers')
    .update(payload)
    .eq('id', id)
    .select()

  if (error) {
    console.error('Error updating reseller:', error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Não foi possível atualizar o revendedor. Registro não encontrado ou sem permissão.')
  }
  return data[0] as Reseller
}

export async function deleteReseller(id: string) {
  const { error } = await supabase
    .from('resellers')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting reseller:', error)
    throw error
  }
}
