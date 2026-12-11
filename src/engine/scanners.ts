import type {
  FindingCategory,
  InspectionReport,
  PrivacyMode,
  SecurityFinding,
  Severity,
} from '../types/argus'
import { inferJsonSchema } from './schema'

const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
  'x-access-token',
  'x-secret-key',
  'x-amz-security-token',
  'x-csrf-token',
  'x-xsrf-token',
  'www-authenticate',
  'proxy-authenticate',
  'x-session-token',
])

const SENSITIVE_HEADER_MARKERS = [
  'secret',
  'token',
  'password',
  'passwd',
  'credential',
  'api-key',
  'apikey',
  'private-key',
  'authorization',
  'cookie',
]

const SAFE_HEADER_ALLOWLIST = new Set([
  'accept',
  'accept-encoding',
  'cache-control',
  'content-length',
  'content-type',
  'host',
  'user-agent',
  'x-correlation-id',
  'x-forwarded-proto',
  'x-principal-id',
  'x-principal-roles',
  'x-request-id',
  'x-tool-caller',
  'x-trace-id',
])

export function maskSensitiveValue(raw: string, prefix = 4, suffix = 4): string {
  if (!raw || raw.length <= 6) return '***'
  let safePrefix = Math.max(0, prefix)
  let safeSuffix = Math.max(0, suffix)
  const maxVisible = Math.max(2, Math.floor(raw.length / 3))

  if (safePrefix + safeSuffix > maxVisible || raw.length - safePrefix - safeSuffix < 4) {
    const visPrefix = safePrefix > 0 ? Math.min(safePrefix, Math.max(1, Math.floor(maxVisible / 2))) : 0
    const visSuffix = safeSuffix > 0 ? Math.min(safeSuffix, Math.max(0, maxVisible - visPrefix)) : 0
    if (visPrefix + visSuffix === 0 || raw.length - visPrefix - visSuffix < 4) {
      return '***'
    }
    safePrefix = visPrefix
    safeSuffix = visSuffix
  }

  return safeSuffix > 0
    ? `${raw.slice(0, safePrefix)}...${raw.slice(-safeSuffix)}`
    : `${raw.slice(0, safePrefix)}...`
}

export function maskPrincipalId(principalId: string): string {
  if (!principalId) return ''
  // Deterministic non-reversible pseudonym p:<12hex> suitable for pure client-side sandbox
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < principalId.length; i++) {
    const c = principalId.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0
  }
  const hex =
    h1.toString(16).padStart(8, '0') +
    h2.toString(16).padStart(8, '0').slice(0, 4)
  return `p:${hex}`
}

export function isSensitiveHeader(name: string): boolean {
  const lowered = name.trim().toLowerCase()
  if (SENSITIVE_HEADER_NAMES.has(lowered)) return true
  if (SAFE_HEADER_ALLOWLIST.has(lowered)) return false
  return SENSITIVE_HEADER_MARKERS.some((marker) => lowered.includes(marker))
}

export function sanitizeHeaders(
  headers: Record<string, string>,
  mode: PrivacyMode,
  maskPrincipal = mode === 'minimal',
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(headers)) {
    const key = k.trim().toLowerCase()
    if (!key) continue
    if (maskPrincipal && key === 'x-principal-id') continue
    if (mode === 'minimal') {
      if (!SAFE_HEADER_ALLOWLIST.has(key) || isSensitiveHeader(key)) continue
      out[key] = v
    } else if (isSensitiveHeader(key)) {
      out[key] = '[REDACTED]'
    } else {
      out[key] = v
    }
  }
  return out
}

export function shannonEntropy(text: string): number {
  if (!text) return 0
  const counts = new Map<string, number>()
  for (const ch of text) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1)
  }
  let entropy = 0
  const len = text.length
  for (const count of counts.values()) {
    const p = count / len
    entropy -= p * Math.log2(p)
  }
  return entropy
}

export function luhnValid(digits: string): boolean {
  const clean = digits.replace(/\D/g, '')
  if (clean.length < 13 || clean.length > 19) return false
  let total = 0
  for (let i = 0; i < clean.length; i++) {
    let num = Number(clean[clean.length - 1 - i])
    if (i % 2 === 1) {
      num *= 2
      if (num > 9) num -= 9
    }
    total += num
  }
  return total % 10 === 0
}

interface Span {
  start: number
  end: number
}

function spansOverlap(start: number, end: number, occupied: Span[]): boolean {
  return occupied.some((s) => start < s.end && s.start < end)
}

interface SecretRule {
  regex: RegExp
  description: string
  severity: Severity
}

const SECRET_RULES: SecretRule[] = [
  {
    regex: /(?<![A-Za-z0-9_])(?:sk|pk|rk)_(?:live|test)_[0-9a-zA-Z_]{20,}(?![A-Za-z0-9_])/g,
    description: 'Stripe API Key',
    severity: 'CRITICAL',
  },
  {
    regex: /(?<![A-Z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Z0-9])/g,
    description: 'AWS Access Key ID',
    severity: 'CRITICAL',
  },
  {
    regex: /(?<![A-Za-z0-9_])(?:gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{22,})(?![A-Za-z0-9_])/g,
    description: 'GitHub Personal Access Token',
    severity: 'CRITICAL',
  },
  {
    regex: /(?<![A-Za-z0-9_-])AIza[0-9A-Za-z_-]{35}(?![A-Za-z0-9_-])/g,
    description: 'Google API Key',
    severity: 'HIGH',
  },
  {
    regex: /(?<![A-Za-z0-9_-])(?:xox[baprs]-[0-9A-Za-z-]{10,}|xapp-\d+-[A-Za-z0-9-]+-\d+-[A-Za-z0-9]+)(?![A-Za-z0-9_-])/g,
    description: 'Slack API Token',
    severity: 'HIGH',
  },
  {
    regex: /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_.+/=-]*/g,
    description: 'JSON Web Token (JWT)',
    severity: 'HIGH',
  },
  {
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/g,
    description: 'Private Key PEM Block',
    severity: 'CRITICAL',
  },
  {
    regex: /(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis|rediss|amqp|amqps):\/\/[^:\s"'<>]+:[^@\s"'<>]+@[^\s"'<>]+/g,
    description: 'Database Connection String with Credentials',
    severity: 'CRITICAL',
  },
]

const CARD_IIN_PREFIXES = new Set(['2', '3', '4', '5', '6', '8'])
const DIGIT_OR_HYPHEN = new Set('0123456789-'.split(''))
const PHONE_BLOCK = new Set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-'.split(''))
const EMAIL_BLOCK = new Set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz._%+-'.split(''))

type BoundaryMode = 'digit_hyphen' | 'alnum' | 'email' | 'phone' | 'phone_plus'

function passesBoundary(text: string, start: number, end: number, mode: BoundaryMode): boolean {
  const prev = start > 0 ? text[start - 1] : ''
  const next = end < text.length ? text[end] : ''
  if (mode === 'digit_hyphen') {
    return !DIGIT_OR_HYPHEN.has(prev) && !DIGIT_OR_HYPHEN.has(next)
  }
  if (mode === 'alnum') {
    return (!prev || !/[A-Za-z0-9]/.test(prev)) && (!next || !/[A-Za-z0-9]/.test(next))
  }
  if (mode === 'email') {
    return !EMAIL_BLOCK.has(prev) && !EMAIL_BLOCK.has(next)
  }
  if (mode === 'phone_plus') {
    return !PHONE_BLOCK.has(prev) && prev !== '+' && (!next || (!/[A-Za-z0-9_]/.test(next)))
  }
  return !PHONE_BLOCK.has(prev) && !PHONE_BLOCK.has(next)
}

interface PiiRule {
  regex: RegExp
  description: string
  severity: Severity
  boundary: BoundaryMode
  validator?: (raw: string) => boolean
}

const PII_RULES: PiiRule[] = [
  {
    regex: /\d{4}(?:[ -]?\d){9,15}/g,
    description: 'Payment Card Number (Luhn-Verified)',
    severity: 'HIGH',
    boundary: 'digit_hyphen',
    validator: (raw) => {
      const clean = raw.replace(/\D/g, '')
      if (!luhnValid(clean)) return false
      if (!CARD_IIN_PREFIXES.has(clean[0]) && !raw.includes('-') && !raw.includes(' ')) return false
      return true
    },
  },
  {
    regex: /(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}/g,
    description: 'US Social Security Number (SSN)',
    severity: 'HIGH',
    boundary: 'digit_hyphen',
  },
  {
    regex: /[A-Z]{5}[0-9]{4}[A-Z]/g,
    description: 'Indian PAN Identifier',
    severity: 'HIGH',
    boundary: 'alnum',
  },
  {
    regex: /[2-9]\d{3}(?:[ -]\d{4}[ -]\d{4}|\d{8})/g,
    description: 'Indian Aadhaar Number',
    severity: 'HIGH',
    boundary: 'digit_hyphen',
  },
  {
    regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,24}/g,
    description: 'Email Address',
    severity: 'MEDIUM',
    boundary: 'email',
  },
  {
    regex: /\+\d{1,3}[ .-]?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{4}/g,
    description: 'Phone Number',
    severity: 'LOW',
    boundary: 'phone_plus',
  },
  {
    regex: /\(\d{3}\)[ .-]?\d{3}[ .-]?\d{4}/g,
    description: 'Phone Number',
    severity: 'LOW',
    boundary: 'phone',
  },
  {
    regex: /\d{3}(?:[ .-]\d{3}[ .-]\d{4}|\d{2}[ .-]\d{5}|\d{7})/g,
    description: 'Phone Number',
    severity: 'LOW',
    boundary: 'phone',
    validator: (raw) => {
      if (raw.length === 10 && /^\d+$/.test(raw)) {
        return '23456789'.includes(raw[0]) && '23456789'.includes(raw[3])
      }
      return true
    },
  },
]

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
const HEX_ONLY_RE = /^[0-9a-fA-F]{32,}$/
const TOKEN_RE = /[A-Za-z0-9+/=_-]{20,}/g

function isEntropyFalsePositive(token: string): boolean {
  if (UUID_RE.test(token)) return true
  if (
    token.startsWith('http_') ||
    token.startsWith('https_') ||
    token.startsWith('urn_') ||
    token.startsWith('sha256_') ||
    token.startsWith('sha1_') ||
    token.startsWith('md5_')
  ) {
    return true
  }
  if (new Set(token).size < 8) return true
  if ((token === token.toLowerCase() || token === token.toUpperCase()) && (token.includes('_') || token.includes('-'))) {
    return true
  }
  if (token.includes('/') && !token.endsWith('=')) {
    const segs = token.split('/').filter(Boolean)
    if (segs.length >= 2 && segs.every((s) => /^[a-z0-9_-]+$/.test(s))) return true
  }
  if (/^[A-Za-z]+$/.test(token) && shannonEntropy(token) < 4.7) return true
  return false
}

export function inspectPayloadText(
  payloadText: string,
  options: {
    scanSecrets?: boolean
    scanPii?: boolean
    scanEntropy?: boolean
    minEntropy?: number
    maxBytes?: number
  } = {},
): InspectionReport {
  const t0 = performance.now()
  const {
    scanSecrets = true,
    scanPii = true,
    scanEntropy = true,
    minEntropy = 4.3,
    maxBytes = 65_536,
  } = options

  if (!payloadText || !payloadText.trim()) {
    return {
      hasLeaks: false,
      findings: [],
      inferredSchema: {},
      inspectionTruncated: false,
      scanTimeMicros: Math.round((performance.now() - t0) * 1000),
    }
  }

  const truncated = payloadText.length > maxBytes
  const text = truncated ? payloadText.slice(0, maxBytes) : payloadText

  const findings: SecurityFinding[] = []
  const occupied: Span[] = []
  const seen = new Set<string>()

  const accept = (start: number, end: number, finding: SecurityFinding) => {
    occupied.push({ start, end })
    const key = `${finding.category}:${finding.description}:${finding.matchedSample}`
    if (seen.has(key) || findings.length >= 100) return
    seen.add(key)
    findings.push(finding)
  }

  if (scanSecrets) {
    for (const rule of SECRET_RULES) {
      rule.regex.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = rule.regex.exec(text)) !== null) {
        const raw = match[0]
        accept(match.index, match.index + raw.length, {
          category: 'SECRET_LEAK' as FindingCategory,
          description: rule.description,
          matchedSample: maskSensitiveValue(raw, 6, 4),
          severity: rule.severity,
          entropyBits: Number(shannonEntropy(raw).toFixed(2)),
        })
      }
    }
  }

  if (scanPii) {
    for (const rule of PII_RULES) {
      rule.regex.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = rule.regex.exec(text)) !== null) {
        const start = match.index
        const rawFull = match[0]
        const end = start + rawFull.length
        if (!passesBoundary(text, start, end, rule.boundary)) continue
        if (spansOverlap(start, end, occupied)) continue
        const raw = rawFull.trim()
        if (rule.validator && !rule.validator(raw)) continue
        accept(start, end, {
          category: 'PII_LEAK',
          description: rule.description,
          matchedSample: maskSensitiveValue(raw, 2, 4),
          severity: rule.severity,
        })
      }
    }
  }

  if (scanEntropy) {
    TOKEN_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = TOKEN_RE.exec(text)) !== null) {
      const start = match.index
      const token = match[0]
      const end = start + token.length
      if (spansOverlap(start, end, occupied)) continue
      if (isEntropyFalsePositive(token)) continue
      const entropy = shannonEntropy(token)
      if (HEX_ONLY_RE.test(token)) {
        if (entropy >= 3.2) {
          accept(start, end, {
            category: 'SECRET_LEAK',
            description: 'High-Entropy Hex Secret',
            matchedSample: maskSensitiveValue(token, 6, 4),
            severity: 'HIGH',
            entropyBits: Number(entropy.toFixed(2)),
          })
        }
        continue
      }
      if (entropy >= minEntropy) {
        accept(start, end, {
          category: 'SECRET_LEAK',
          description: 'High-Entropy Secret Token',
          matchedSample: maskSensitiveValue(token, 4, 4),
          severity: 'HIGH',
          entropyBits: Number(entropy.toFixed(2)),
        })
      }
    }
  }

  const inferredSchema = truncated ? {} : inferJsonSchema(text)

  return {
    hasLeaks: findings.length > 0,
    findings,
    inferredSchema,
    inspectionTruncated: truncated,
    scanTimeMicros: Math.max(12, Math.round((performance.now() - t0) * 1000)),
  }
}
