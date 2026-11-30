export const ITEM_CATEGORIES = [
  'Perabot',
  'Elektronik',
  'Buku & Alat Tulis',
  'Pakaian',
  'Perkakas Dapur',
  'Kanak-kanak',
  'Lain-lain',
];

export const ITEM_CONDITIONS = [
  'Seperti Baharu',
  'Baik',
  'Perlu Baiki Ringan',
];

export const ITEM_STATUSES = [
  'Tersedia',
  'Ditempah',
  'Sudah Diambil',
];

export const REQUEST_STATUSES = [
  'Menunggu',
  'Diterima',
  'Ditolak',
];

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export function sanitizeMultiline(value, maxLength = 1000) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}
