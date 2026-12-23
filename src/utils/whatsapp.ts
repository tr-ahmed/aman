// Formats Egyptian mobile numbers (01xxxxxxxxx -> 201xxxxxxxxx) and opens WhatsApp share

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  let intl = digits;
  if (digits.startsWith("01") && digits.length === 11) {
    intl = `2${digits}`;
  } else if (digits.startsWith("00")) {
    intl = digits.slice(2);
  }
  const encoded = encodeURIComponent(message);
  return intl ? `https://wa.me/${intl}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function openWhatsAppMessage(phone: string, message: string): void {
  if (typeof window === "undefined") return;
  window.open(buildWhatsAppUrl(phone, message), "_blank", "noopener,noreferrer");
}
