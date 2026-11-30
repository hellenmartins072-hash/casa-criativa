import { supabase } from '../supabase'
import type { Database } from '../database.types'
import {
  normalizeDateValue,
  normalizeNullableNumber,
  normalizeNullableString,
  pickAllowedFields,
} from '../utils/payload'

const CLIENT_COLUMNS = [
  'full_name',
  'whatsapp',
  'additional_phone',
  'email',
  'cpf',
  'address',
  'birth_date',
  'children_birthdays',
  'store_ids',
  'client_type',
  'status',
  'is_vip',
  'preferred_payment',
  'accepts_boleto',
  'social_media',
  'instagram',
  'posts_products',
  'discount_percentage',
  'was_referred',
  'referrer_name',
  'company_id',
  'notes',
  'internal_alert',
  'referral_credit',
] as const

function buildClientPayload(client: Partial<Client>) {
  const payload = pickAllowedFields(client, CLIENT_COLUMNS)

  if ('birth_date' in payload) {
    payload.birth_date = normalizeDateValue(payload.birth_date)
  }
  if ('company_id' in payload) {
    payload.company_id = normalizeNullableString(payload.company_id)
  }
  if ('preferred_payment' in payload) {
    payload.preferred_payment = normalizeNullableString(payload.preferred_payment)
  }
  if (payload.client_type === '') {
    delete payload.client_type
  }
  if (payload.status === '') {
    delete payload.status
  }
  if ('discount_percentage' in payload) {
    payload.discount_percentage = normalizeNullableNumber(payload.discount_percentage)
  }
  if ('referral_credit' in payload) {
    payload.referral_credit = normalizeNullableNumber(payload.referral_credit)
  }

  return payload
}

export type Client = {
  id: string
  full_name: string
  whatsapp: string
  additional_phone?: string | null
  email?: string | null
  cpf?: string | null
  address?: string | null
  birth_date?: string | null
  children_birthdays?: any | null
  store_ids?: string[] | null
  client_type?: 'Varejo' | 'Revenda' | 'Corporativo'
  status?: 'Ativo' | 'Despedido'
  is_vip?: boolean
  preferred_payment?: 'PIX' | 'Cartão de crédito' | 'Cartão de débito' | 'Transferência' | 'Boleto' | 'Dinheiro' | null
  accepts_boleto?: boolean
  social_media?: string | null
  instagram?: string | null
  posts_products?: boolean
  discount_percentage?: number | null
  was_referred?: boolean
  referrer_name?: string | null
  company_id?: string | null
  notes?: string | null
  internal_alert?: string | null
  created_at?: string
  orders?: {
    id: string
    order_number: number
    created_at: string
    total_amount: number
    status: string
  }[]
}

export async function getClients() {
  const { data, error } = await supabase
    .from('clients')
    .select(`*, orders(id, order_number, created_at, total_amount, status)`)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching clients:', error)
    throw error
  }
  return data
}

export async function getClient(id: string) {
  const { data, error } = await supabase
    .from('clients')
    .select(`*, orders(id, order_number, created_at, total_amount, status)`)
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching client:', error)
    throw error
  }
  return data
}

export async function createClient(client: Partial<Client>) {
  if (client.full_name && client.whatsapp) {
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('full_name', client.full_name)
      .eq('whatsapp', client.whatsapp)
      .limit(1)

    if (existing && existing.length > 0) {
      throw new Error('Já existe um cliente cadastrado com este mesmo nome e telefone.')
    }
  }

  const payload = buildClientPayload(client)

  const { data, error } = await supabase
    .from('clients')
    .insert([payload])
    .select()

  if (error) {
    console.error('Error creating client:', error)
    throw error
  }
  return data ? data[0] : null
}

export async function updateClient(id: string, client: Partial<Client>) {
  if (client.full_name && client.whatsapp) {
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('full_name', client.full_name)
      .eq('whatsapp', client.whatsapp)
      .neq('id', id)
      .limit(1)

    if (existing && existing.length > 0) {
      throw new Error('Já existe outro cliente cadastrado com este mesmo nome e telefone.')
    }
  }

  const payload = buildClientPayload(client)

  const { data, error } = await supabase
    .from('clients')
    .update(payload)
    .eq('id', id)
    .select()

  if (error) {
    console.error('Error updating client:', error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Não foi possível atualizar o cliente. Registro não encontrado ou sem permissão.')
  }
  return data[0]
}

export async function deleteClient(id: string) {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting client:', error)
    throw error
  }
  return true
}
