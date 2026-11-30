export interface PiiRedactionResult {
  sanitizedText: string;
  redacted: boolean;
  detectedTypes: Array<'aadhaar' | 'otp' | 'ifsc' | 'bank_account'>;
}

/**
 * Active PII Redaction Guardrail
 * Immediately replaces 12-digit Aadhaar numbers, 6-digit OTPs, 11-character IFSC codes,
 * and 9-18 digit bank account numbers with [REDACTED] before state or transcript storage.
 */
export function redactSensitivePii(rawInput: string): PiiRedactionResult {
  let text = rawInput;
  const detectedTypes = new Set<'aadhaar' | 'otp' | 'ifsc' | 'bank_account'>();

  // 1. IFSC code pattern: 4 uppercase/lowercase letters + 0 + 6 alphanumeric chars (e.g. SBIN0001234)
  const ifscRegex = /\b[A-Za-z]{4}0[A-Za-z0-9]{6}\b/g;
  if (ifscRegex.test(text)) {
    detectedTypes.add('ifsc');
    text = text.replace(ifscRegex, '[REDACTED]');
  }

  // 2. 12-digit Aadhaar numbers (continuous or grouped as 4-4-4 with spaces/hyphens)
  const aadhaarGroupedRegex = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g;
  if (aadhaarGroupedRegex.test(text)) {
    detectedTypes.add('aadhaar');
    text = text.replace(aadhaarGroupedRegex, '[REDACTED]');
  }

  const aadhaarContinuousRegex = /\b\d{12}\b/g;
  if (aadhaarContinuousRegex.test(text)) {
    detectedTypes.add('aadhaar');
    text = text.replace(aadhaarContinuousRegex, '[REDACTED]');
  }

  // 3. Bank account numbers (9 to 18 digits, possibly separated by spaces/hyphens)
  const bankAcctRegex = /\b\d{9,18}\b/g;
  if (bankAcctRegex.test(text)) {
    detectedTypes.add('bank_account');
    text = text.replace(bankAcctRegex, '[REDACTED]');
  }

  // 4. 6-digit OTP codes (standalone 6 digits or spaced 3-3 digits)
  const otpSixRegex = /\b\d{6}\b/g;
  if (otpSixRegex.test(text)) {
    detectedTypes.add('otp');
    text = text.replace(otpSixRegex, '[REDACTED]');
  }

  const otpSpacedRegex = /\b(?:otp|code|pin|ओटीपी|ఓటీపీ)\s*(?:is|hai|है|అంటే|:)?\s*(\d{3}[\s-]\d{3})\b/gi;
  if (otpSpacedRegex.test(text)) {
    detectedTypes.add('otp');
    text = text.replace(otpSpacedRegex, (match, digits) => match.replace(digits, '[REDACTED]'));
  }

  return {
    sanitizedText: text,
    redacted: detectedTypes.size > 0,
    detectedTypes: Array.from(detectedTypes),
  };
}
