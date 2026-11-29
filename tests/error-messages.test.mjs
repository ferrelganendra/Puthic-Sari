import assert from 'node:assert/strict'
import { explainError, explainErrorAsync } from '../src/lib/errorMessages.js'

const cases = [
  ['Grab Same Day service time must between 09.00 and 14.00. Same day service cannot be above 14:00 time.', /Grab Same Day hanya tersedia pukul 09\.00–14\.00/],
  ['Invalid login credentials', /Invalid login credentials/],
  ['new row violates row-level security policy', /row-level security policy/],
  ['duplicate key value violates unique constraint', /duplicate key value/],
  ['Bucket not found', /Bucket not found/],
  ['No sufficient balance', /No sufficient balance/],
  ['Midtrans Snap API timeout', /Midtrans Snap API timeout/],
  ['column checkout_orders.foo does not exist', /column checkout_orders\.foo does not exist/],
  ['Biteship API returned 422: invalid postal code', /invalid postal code/],
  ['Unexpected provider error 9182', /Unexpected provider error 9182/],
]

for (const [raw, detail] of cases) {
  const message = explainError(new Error(raw))
  assert.match(message, detail, `must retain useful detail: ${raw}`)
  assert.doesNotMatch(message, /sk_live_|eyJ[A-Za-z0-9_-]{20,}/, 'must not expose credentials or JWTs')
}

const secret = explainError(new Error('Request failed with apikey sk_live_12345678901234567890'))
assert.doesNotMatch(secret, /sk_live_12345678901234567890/)

const edgeError = new Error('Edge Function returned a non-2xx status code')
edgeError.context = new Response(JSON.stringify({
  success: false,
  error: 'Grab Same Day service time must between 09.00 and 14.00.',
}), { status: 422, headers: { 'content-type': 'application/json' } })
assert.match(await explainErrorAsync(edgeError, 'Shipment gagal.'), /Grab Same Day service time/)

const successError = new Error('FunctionsHttpError')
successError.context = new Response(JSON.stringify({
  success: false,
  error: 'invalid postal code',
}), { status: 200, headers: { 'content-type': 'application/json' } })
assert.match(await explainErrorAsync(successError, 'Shipment gagal.'), /invalid postal code/)

const plainTextError = new Error('Function returned 502')
plainTextError.context = new Response('Biteship provider overloaded', { status: 502 })
assert.match(await explainErrorAsync(plainTextError, 'Shipment gagal.'), /Biteship provider overloaded/)

console.log(`error messages: ${cases.length} categories, HTTP response bodies, secret redaction ok`)
