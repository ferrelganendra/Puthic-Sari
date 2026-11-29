const rawMessage = (error) => {
  if (!error) return ''
  if (typeof error === 'string') return error
  const details = [error.message, error.error, error.details, error.hint, error.code]
    .filter(Boolean)
    .join(': ')
  return String(details || '')
}

const safeDetail = (message) => message
  .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [redacted]')
  .replace(/\b(?:eyJ[A-Za-z0-9_-]{20,}|sk_(?:live|test)_[A-Za-z0-9]+)\b/g, '[redacted credential]')
  .replace(/(apikey|api[_ -]?key|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]')

const withDetail = (summary, message) => `${summary}\n\nDetail: ${safeDetail(message)}`

export async function explainErrorAsync(error, fallback) {
  const response = error?.context
  if (response && typeof response.clone === 'function') {
    const text = await response.clone().text().catch(() => '')
    let body = text
    try { body = JSON.parse(text) } catch { /* plain-text error response */ }
    const detail = rawMessage(body)
    if (detail) return explainError(new Error(detail), fallback)
  }
  return explainError(error, fallback)
}

export function explainError(error, fallback = 'Terjadi kendala. Coba ulangi. Jika masih gagal, hubungi admin.') {
  const message = rawMessage(error).trim()

  if (!message) return fallback

  if (/grab same day|same day service time|cannot be above 14:00/i.test(message)) {
    return withDetail('Grab Same Day hanya tersedia pukul 09.00–14.00. Di luar jam tersebut, pilih kurir lain atau buat shipment saat layanan tersedia.', message)
  }
  if (/failed to fetch|networkerror|load failed|network request failed|fetch/i.test(message)) {
    return withDetail('Koneksi ke server gagal. Cek internet, lalu coba lagi.', message)
  }
  if (/jwt|session|refresh token|auth session|not authenticated|unauthorized|401/i.test(message)) {
    return withDetail('Sesi login sudah habis atau tidak valid. Silakan login ulang.', message)
  }
  if (/permission denied|row level security|rls|not authorized|forbidden|403/i.test(message)) {
    return withDetail('Akses ditolak. Periksa izin akun dan kebijakan akses data.', message)
  }
  if (/duplicate key|already registered|already exists|23505/i.test(message)) {
    return withDetail('Data duplikat; periksa data yang sudah tersimpan.', message)
  }
  if (/violates foreign key|23503/i.test(message)) {
    return withDetail('Data terkait tidak lengkap atau sudah dihapus.', message)
  }
  if (/invalid input syntax|invalid value|22p02/i.test(message)) {
    return withDetail('Format data tidak sesuai; periksa input.', message)
  }
  if (/storage|bucket|object/i.test(message)) {
    return withDetail('Operasi penyimpanan file gagal; periksa file dan konfigurasi storage.', message)
  }
  if (/no sufficient balance|saldo/i.test(message)) {
    return withDetail('Saldo Biteship tidak cukup; top up saldo lalu coba lagi.', message)
  }
  if (/midtrans|snap|payment|pembayaran/i.test(message)) {
    return withDetail('Pembayaran gagal diproses; periksa status dan konfigurasi Midtrans.', message)
  }
  if (/biteship|ongkir|kurir|shipment|waybill|pickup/i.test(message)) {
    return withDetail('Pengiriman gagal diproses; periksa alamat, layanan kurir, dan saldo Biteship.', message)
  }
  if (/supabase|postgrest|database|relation|column/i.test(message)) {
    return withDetail('Operasi database gagal; periksa tabel, kolom, dan izin Supabase.', message)
  }
  if (/env|api_key|client_key|belum dikonfigurasi|not configured/i.test(message)) {
    return withDetail('Konfigurasi layanan belum lengkap.', message)
  }

  return withDetail(fallback, message)
}
