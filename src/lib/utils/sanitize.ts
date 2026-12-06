/**
 * Security, Privacy, Geographic & Formatting Helpers
 */

export function sanitizeText(input: string, maxLength = 2000): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export function maskPhoneNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '******';
  return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
}

export function maskUpiId(upi: string | null | undefined): string | null {
  if (!upi) return null;
  const parts = upi.split('@');
  if (parts.length !== 2) return '***';
  const handle = parts[0];
  const visible = handle.length > 2 ? handle.slice(0, 2) : handle.slice(0, 1);
  return `${visible}***@${parts[1]}`;
}

export function maskDocumentNumber(docNumber: string): string {
  const clean = docNumber.replace(/\s+/g, '');
  if (clean.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  if (raw.startsWith('+') && digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

/**
 * Strictly validates and normalizes Indian +91 10-digit mobile numbers (6xxx-9xxx).
 */
export function normalizeStrictIndianMobile(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s()-]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) {
    if (!cleaned.startsWith('+') || cleaned.startsWith('+91')) {
      return `+${digits}`;
    }
  }
  if (digits.length === 11 && /^0[6-9]\d{9}$/.test(digits)) {
    return `+91${digits.slice(1)}`;
  }
  return null;
}

export type OtpCountryIso = 'IN' | 'AE' | 'SG' | 'SA' | 'MY' | 'GB' | 'US';

export interface OtpCountryOption {
  iso: OtpCountryIso;
  dialCode: string;
  label: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const OTP_COUNTRY_OPTIONS: OtpCountryOption[] = [
  {
    iso: 'IN',
    dialCode: '+91',
    label: 'India',
    flag: '🇮🇳',
    minDigits: 10,
    maxDigits: 10,
    placeholder: '9876543210',
  },
  {
    iso: 'AE',
    dialCode: '+971',
    label: 'United Arab Emirates',
    flag: '🇦🇪',
    minDigits: 9,
    maxDigits: 9,
    placeholder: '501234567',
  },
  {
    iso: 'SG',
    dialCode: '+65',
    label: 'Singapore',
    flag: '🇸🇬',
    minDigits: 8,
    maxDigits: 8,
    placeholder: '81234567',
  },
  {
    iso: 'SA',
    dialCode: '+966',
    label: 'Saudi Arabia',
    flag: '🇸🇦',
    minDigits: 9,
    maxDigits: 9,
    placeholder: '501234567',
  },
  {
    iso: 'MY',
    dialCode: '+60',
    label: 'Malaysia',
    flag: '🇲🇾',
    minDigits: 9,
    maxDigits: 10,
    placeholder: '123456789',
  },
  {
    iso: 'GB',
    dialCode: '+44',
    label: 'United Kingdom',
    flag: '🇬🇧',
    minDigits: 10,
    maxDigits: 10,
    placeholder: '7700900123',
  },
  {
    iso: 'US',
    dialCode: '+1',
    label: 'United States / Canada',
    flag: '🇺🇸',
    minDigits: 10,
    maxDigits: 10,
    placeholder: '4155551234',
  },
];

export function getOtpCountryOption(iso: OtpCountryIso = 'IN'): OtpCountryOption {
  return OTP_COUNTRY_OPTIONS.find((item) => item.iso === iso) ?? OTP_COUNTRY_OPTIONS[0];
}

export function normalizePhoneForCountry(
  raw: string,
  countryIso: OtpCountryIso = 'IN'
): { e164: string | null; error?: string } {
  if (countryIso === 'IN') {
    const e164 = normalizeStrictIndianMobile(raw);
    return e164
      ? { e164 }
      : {
          e164: null,
          error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (+91).',
        };
  }

  const country = getOtpCountryOption(countryIso);
  const dialDigits = country.dialCode.replace(/\D/g, '');
  const trimmed = raw.trim();
  let digits = trimmed.replace(/\D/g, '');

  if (trimmed.startsWith('+') && digits.startsWith(dialDigits)) {
    digits = digits.slice(dialDigits.length);
  } else if (digits.length > country.maxDigits && digits.startsWith(dialDigits)) {
    digits = digits.slice(dialDigits.length);
  }

  if (digits.startsWith('0') && digits.length > country.minDigits) {
    digits = digits.slice(1);
  }

  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    const expectedLen =
      country.minDigits === country.maxDigits
        ? `${country.minDigits}`
        : `${country.minDigits}-${country.maxDigits}`;
    return {
      e164: null,
      error: `Enter a valid ${expectedLen}-digit mobile number for ${country.label} (${country.dialCode}).`,
    };
  }

  return { e164: `${country.dialCode}${digits}` };
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function calculateDistanceKm(
  lat1: number | null | undefined,
  lon1: number | null | undefined,
  lat2: number | null | undefined,
  lon2: number | null | undefined
): number | null {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  ) {
    return null;
  }

  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * RFC-4180 CSV escaping with formula-injection protection.
 */
export function escapeCsvCell(value: unknown): string {
  let str = value == null ? '' : String(value);
  // Mitigate spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function formatInr(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return '₹0';
  return `₹${amount.toLocaleString('en-IN')}`;
}
