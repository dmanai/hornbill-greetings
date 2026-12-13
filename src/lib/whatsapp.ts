/**
 * Strip all non-digits from a phone input. If exactly 10 digits, prepend '91'.
 * Returns empty string if fewer than 10 digits remain.
 */
export function normalizeWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits.length >= 10 ? digits : '';
}

/**
 * Build a WhatsApp share URL targeting a specific contact if valid digits
 * are provided, or opening WhatsApp's contact picker when left blank.
 */
export function buildWhatsAppShareUrl(rawPhone: string, messageText: string): string {
  const digits = normalizeWhatsAppDigits(rawPhone);
  const encoded = encodeURIComponent(messageText);
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
