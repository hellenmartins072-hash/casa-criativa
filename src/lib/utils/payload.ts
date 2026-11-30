/**
 * Picks only allowed database column keys from a partial object so that
 * relationship data (e.g. `orders`, `contacts`, `products`) and computed
 * UI fields (e.g. `client_code`, `reseller_code`) are never sent to Supabase.
 */
export function pickAllowedFields<T extends Record<string, unknown>>(
  source: Partial<T>,
  allowedKeys: readonly string[]
): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      payload[key] = source[key]
    }
  }
  return payload
}

/**
 * Returns a shallow copy of an object without the specified keys.
 */
export function omitKeys<T extends Record<string, unknown>>(
  source: T,
  keysToOmit: readonly string[]
): Partial<T> {
  const copy: Record<string, unknown> = { ...source }
  for (const key of keysToOmit) {
    delete copy[key]
  }
  return copy as Partial<T>
}

/**
 * Normalizes a date string to `YYYY-MM-DD`, converting empty strings to `null`
 * so Postgres `DATE` columns do not fail on `""`.
 */
export function normalizeDateValue(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  return String(value).slice(0, 10)
}

/**
 * Converts empty strings (or `"none"` sentinel) to `null` for nullable UUID/text/enum columns.
 */
export function normalizeNullableString(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '' || value === 'none') return null
  return String(value)
}

/**
 * Converts empty strings or NaN to `null` for nullable numeric/integer columns.
 */
export function normalizeNullableNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isNaN(num) ? null : num
}
