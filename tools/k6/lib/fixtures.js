import http from 'k6/http';

// Valid minimal 1x1 transparent PNG (67 bytes)
const MINIMAL_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

export function createPngFile(filename = 'k6-proof.png') {
  return http.file(MINIMAL_PNG_BYTES.buffer, filename, 'image/png');
}

export function uniqueTag(prefix = 'k6') {
  const rnd = Math.floor(Math.random() * 1000000).toString(36);
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  return `${prefix}-${Date.now().toString(36)}-${vu}-${iter}-${rnd}`;
}

/**
 * Uses @example.com (RFC 2606) so backend isReservedDummyEmail() skips live Resend emails.
 */
export function dummyEmail(prefix = 'k6-user') {
  return `${uniqueTag(prefix)}@example.com`;
}

export function dummyWhatsapp(seed = 0) {
  const tail = String((Date.now() + seed + Math.floor(Math.random() * 9000)) % 100000000).padStart(8, '0');
  return `0812${tail}`;
}

export function isoDateOffset(daysFromNow = 0) {
  const d = new Date(Date.now() + daysFromNow * 86400000);
  return d.toISOString();
}

export function ymdDateOffset(daysFromNow = 0) {
  return isoDateOffset(daysFromNow).slice(0, 10);
}
