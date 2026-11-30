import { supabase } from '../supabase'
import { normalizeNullableNumber, pickAllowedFields } from '../utils/payload'

const SUPPLIER_COLUMNS = [
  'name',
  'document',
  'phone',
  'email',
  'instagram',
  'address',
  'type',
  'provided_items',
  'average_delivery_days',
  'payment_conditions',
  'notes',
] as const

const SUPPLIER_PRODUCT_COLUMNS = [
  'supplier_id',
  'product_name',
  'price',
  'notes',
] as const

function buildSupplierPayload(supplier: Partial<Supplier>) {
  const payload = pickAllowedFields(supplier, SUPPLIER_COLUMNS)

  if ('average_delivery_days' in payload) {
    payload.average_delivery_days = normalizeNullableNumber(payload.average_delivery_days)
  }

  return payload
}

function buildSupplierProductPayload(product: Partial<SupplierProduct>) {
  const payload = pickAllowedFields(product, SUPPLIER_PRODUCT_COLUMNS)

  if ('price' in payload) {
    payload.price = normalizeNullableNumber(payload.price) ?? 0
  }

  return payload
}

export type SupplierProduct = {
  id: string
  supplier_id: string
  product_name: string
  price: number
  notes?: string | null
  created_at?: string
}

export type Supplier = {
  id: string
  name: string
  document?: string | null
  phone?: string | null
  email?: string | null
  instagram?: string | null
  address?: string | null
  type?: string | null
  provided_items?: string | null
  average_delivery_days?: number | null
  payment_conditions?: string | null
  status?: 'Ativo' | 'Inativo'
  notes?: string | null
  created_at: string
  products?: SupplierProduct[]
}

export async function getSuppliers() {
  const { data, error } = await supabase
    .from('suppliers')
    .select(`
      *,
      supplier_products(*)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.warn('Error fetching suppliers with products, falling back to basic query:', error)
    // Fallback case: the supplier_products table might not exist yet
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('suppliers')
      .select('*')
      .order('created_at', { ascending: false })
      
    if (fallbackError) {
      console.error('Error in fallback suppliers query:', fallbackError)
      throw fallbackError
    }
    
    return fallbackData.map(supplier => ({
      ...supplier,
      products: []
    })) as Supplier[]
  }
  
  return data.map(({ supplier_products, ...supplier }) => ({
    ...supplier,
    products: supplier_products
  })) as Supplier[]
}

export async function getSupplier(id: string) {
  const { data, error } = await supabase
    .from('suppliers')
    .select(`
      *,
      supplier_products(*)
    `)
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching supplier:', error)
    throw error
  }
  
  const supplierData = data as any
  if (supplierData && supplierData.supplier_products) {
    supplierData.products = supplierData.supplier_products
    delete supplierData.supplier_products
  }
  
  return supplierData as Supplier
}

export async function createSupplier(supplier: Partial<Supplier>) {
  const payload = buildSupplierPayload(supplier)

  const { data, error } = await supabase
    .from('suppliers')
    .insert([payload])
    .select()

  if (error) {
    console.error('Error creating supplier:', error)
    throw error
  }
  return data ? data[0] : null
}

export async function updateSupplier(id: string, supplier: Partial<Supplier>) {
  const payload = buildSupplierPayload(supplier)

  const { data, error } = await supabase
    .from('suppliers')
    .update(payload)
    .eq('id', id)
    .select()

  if (error) {
    console.error('Error updating supplier:', error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Não foi possível atualizar o fornecedor. Registro não encontrado ou sem permissão.')
  }
  return data[0]
}

export async function deleteSupplier(id: string) {
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting supplier:', error)
    throw error
  }
  return true
}

// --- Produtos de Fornecedores ---

export async function getSupplierProducts(supplierId: string) {
  const { data, error } = await supabase
    .from('supplier_products')
    .select('*')
    .eq('supplier_id', supplierId)
    .order('product_name', { ascending: true })

  if (error) throw error
  return data as SupplierProduct[]
}

export async function createSupplierProduct(product: Partial<SupplierProduct>) {
  const payload = buildSupplierProductPayload(product)
  const { data, error } = await supabase
    .from('supplier_products')
    .insert([payload])
    .select()

  if (error) throw error
  return data[0] as SupplierProduct
}

export async function updateSupplierProduct(id: string, product: Partial<SupplierProduct>) {
  const payload = buildSupplierProductPayload(product)
  const { data, error } = await supabase
    .from('supplier_products')
    .update(payload)
    .eq('id', id)
    .select()

  if (error) throw error
  return data[0] as SupplierProduct
}

export async function deleteSupplierProduct(id: string) {
  const { error } = await supabase
    .from('supplier_products')
    .delete()
    .eq('id', id)

  if (error) throw error
  return true
}
