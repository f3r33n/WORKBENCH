
import type { OperationResult } from '../common/types';
import { decodeUtf8Base64, encodeUtf8Base64 } from './base64';

// JWT structural decoder only. It does not verify signatures.

export type JwtExpiryStatus =
  | 'expired'
  | 'not-yet-valid'
  | 'active-window'
  | 'no-expiry';

export interface JwtStandardClaimSummary {
  iss?: string;
  sub?: string;
  aud?: string;
  jti?: string;
  exp?: { raw: number; isoUtc: string; localFormatted: string };
  iat?: { raw: number; isoUtc: string; localFormatted: string };
  nbf?: { raw: number; isoUtc: string; localFormatted: string };
}

export interface JwtDecodeResult {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  headerFormattedJson: string;
  payloadFormattedJson: string;
  signatureSegment: string;
  claims: JwtStandardClaimSummary;
  expiryStatus: JwtExpiryStatus;
  expiryMessage: string;
  signatureVerified: false;
  securityNotice: string;
}

const JWT_BASE64URL_REGEX = /^[A-Za-z0-9_-]+$/;
const JWT_SIGNATURE_REGEX = /^[A-Za-z0-9_-]*$/;

function formatEpochSeconds(epochSec: number): {
  raw: number;
  isoUtc: string;
  localFormatted: string;
} | null {
  if (!Number.isFinite(epochSec)) return null;

  const date = new Date(epochSec * 1000);

  if (Number.isNaN(date.getTime())) return null;

  return {
    raw: epochSec,
    isoUtc: date.toISOString(),
    localFormatted: date.toLocaleString(),
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeJwtJsonSegment(
  segment: string,
  label: 'header' | 'payload',
): OperationResult<Record<string, unknown>> {
  if (!JWT_BASE64URL_REGEX.test(segment) || segment.length % 4 === 1) {
    return {
      ok: false,
      error: `Invalid JWT ${label}: expected unpadded Base64URL characters only.`,
    };
  }

  const decoded = decodeUtf8Base64(segment, true);

  if (!decoded.ok) {
    return {
      ok: false,
      error: `Invalid JWT ${label} Base64URL: ${decoded.error}`,
    };
  }

  // Reject non-canonical Base64URL encodings.
  const canonical = encodeUtf8Base64(decoded.data.outputText, true).outputText;

  if (canonical !== segment) {
    return {
      ok: false,
      error: `Invalid JWT ${label}: non-canonical Base64URL encoding.`,
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(decoded.data.outputText);
  } catch {
    return {
      ok: false,
      error: `Decoded JWT ${label} is not valid JSON.`,
    };
  }

  if (!isPlainRecord(parsed)) {
    return {
      ok: false,
      error: `Decoded JWT ${label} must be a JSON object.`,
    };
  }

  return { ok: true, data: parsed };
}

export function decodeJwtToken(
  rawToken: string,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000),
): OperationResult<JwtDecodeResult> {
  const securityNotice =
    'Decoder only: JWT signature verification was NOT performed. Do not treat this decoded token as verified, authentic, or secure.';

  const trimmed = rawToken.trim();

  if (trimmed === '') {
    return {
      ok: false,
      error: 'Paste a JWT token (header.payload.signature) to decode it.',
    };
  }

  // Allow users to paste an Authorization header value.
  const normalized = trimmed.replace(/^Bearer\s+/i, '');
  const segments = normalized.split('.');

  if (segments.length !== 3) {
    return {
      ok: false,
      error: `Invalid JWT structure: expected 3 dot-separated segments (header.payload.signature), found ${segments.length}.`,
    };
  }

  const [headerPart, payloadPart, signaturePart] = segments as [
    string,
    string,
    string,
  ];

  if (!headerPart || !payloadPart) {
    return {
      ok: false,
      error: 'Malformed JWT: header and payload segments cannot be empty.',
    };
  }

  if (
    !JWT_SIGNATURE_REGEX.test(signaturePart) ||
    signaturePart.length % 4 === 1
  ) {
    return {
      ok: false,
      error: 'Invalid JWT signature segment: expected valid unpadded Base64URL characters.',
    };
  }

  const headerResult = decodeJwtJsonSegment(headerPart, 'header');

  if (!headerResult.ok) return headerResult;

  const payloadResult = decodeJwtJsonSegment(payloadPart, 'payload');

  if (!payloadResult.ok) return payloadResult;

  const headerObj = headerResult.data;
  const payloadObj = payloadResult.data;

  const claims: JwtStandardClaimSummary = {};

  if (typeof payloadObj.iss === 'string') claims.iss = payloadObj.iss;
  if (typeof payloadObj.sub === 'string') claims.sub = payloadObj.sub;
  if (typeof payloadObj.jti === 'string') claims.jti = payloadObj.jti;

  if (typeof payloadObj.aud === 'string') {
    claims.aud = payloadObj.aud;
  } else if (Array.isArray(payloadObj.aud)) {
    const audiences = payloadObj.aud.filter(
      (value): value is string => typeof value === 'string',
    );

    if (audiences.length > 0) {
      claims.aud = audiences.join(', ');
    }
  }

  if (typeof payloadObj.exp === 'number') {
    const formatted = formatEpochSeconds(payloadObj.exp);
    if (formatted) claims.exp = formatted;
  }

  if (typeof payloadObj.iat === 'number') {
    const formatted = formatEpochSeconds(payloadObj.iat);
    if (formatted) claims.iat = formatted;
  }

  if (typeof payloadObj.nbf === 'number') {
    const formatted = formatEpochSeconds(payloadObj.nbf);
    if (formatted) claims.nbf = formatted;
  }

  const now = Number.isFinite(nowEpochSeconds)
    ? nowEpochSeconds
    : Math.floor(Date.now() / 1000);

  let expiryStatus: JwtExpiryStatus = 'no-expiry';
  let expiryMessage = 'No "exp" expiration claim is present in the payload.';

  // An expired token remains expired even if its nbf claim is also in the future.
  if (claims.exp && now >= claims.exp.raw) {
    expiryStatus = 'expired';
    expiryMessage = `Token appears expired as of ${claims.exp.isoUtc} (based on your device clock).`;
  } else if (claims.nbf && now < claims.nbf.raw) {
    expiryStatus = 'not-yet-valid';
    expiryMessage = `Token is not yet valid ("nbf" is ${claims.nbf.isoUtc}).`;
  } else if (claims.exp) {
    expiryStatus = 'active-window';
    expiryMessage = `Token is within its expiration window until ${claims.exp.isoUtc} (signature not verified).`;
  }

  return {
    ok: true,
    data: {
      header: headerObj,
      payload: payloadObj,
      headerFormattedJson: JSON.stringify(headerObj, null, 2),
      payloadFormattedJson: JSON.stringify(payloadObj, null, 2),
      signatureSegment: signaturePart,
      claims,
      expiryStatus,
      expiryMessage,
      signatureVerified: false,
      securityNotice,
    },
  };
}
