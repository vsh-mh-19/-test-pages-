import { useState } from 'react'
import { ArrowRight, CheckCircle2, Layers, Lock, ShieldCheck, Terminal, XCircle } from 'lucide-react'
import { WIRE_SCHEMA_JSON } from '../data/repoKnowledge'
import type { RouteId } from './CommandPalette'

const WIRE_FIELDS = [
  { idx: 1, name: 'event_id', type: 'string (UUID4)', desc: 'Unique immutable Telemetry Event identifier' },
  { idx: 2, name: 'timestamp_epoch_ms', type: 'int64', desc: 'Unix epoch timestamp in milliseconds' },
  { idx: 3, name: 'duration_nanos', type: 'int64', desc: 'Monotonic request execution duration in nanoseconds' },
  { idx: 4, name: 'http_method', type: 'string', desc: 'Canonical uppercase HTTP method (GET, POST, etc.)' },
  { idx: 5, name: 'route_template', type: 'string', desc: 'Framework parameterized pattern (e.g. /api/v1/orders/{id})' },
  { idx: 6, name: 'path', type: 'string', desc: 'Literal request URI without query string parameters' },
  { idx: 7, name: 'response_status', type: 'int32', desc: 'Observed HTTP status code (499 on disconnect)' },
  { idx: 8, name: 'principal_id', type: 'string', desc: 'Authenticated principal or p:<12hex> pseudonym in minimal mode' },
  { idx: 9, name: 'roles', type: 'string[]', desc: 'Assigned SecurityContext authorities or ASGI auth scopes' },
  { idx: 10, name: 'request_headers', type: 'map<string,string>', desc: 'Sanitized headers with sensitive tokens [REDACTED]' },
  { idx: 11, name: 'response_headers', type: 'map<string,string>', desc: 'Sanitized response headers (Set-Cookie redacted)' },
  { idx: 12, name: 'request_payload', type: 'bytes (b64)', desc: 'Request body capped at 65,536 bytes (omitted in minimal)' },
  { idx: 13, name: 'response_payload', type: 'bytes (b64)', desc: 'Response body capped at 65,536 bytes (omitted in minimal)' },
  { idx: 14, name: 'payload_truncated', type: 'boolean', desc: 'True when request or response exceeded 64 KB cap' },
]

export function ArchitecturePage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const [selectedField, setSelectedField] = useState(WIRE_FIELDS[4])
  const [cbState, setCbState] = useState<'CLOSED' | 'OPEN' | 'HALF_OPEN'>('CLOSED')

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-400">
          <Layers className="h-3.5 w-3.5" /> ADR 0001 &amp; System Specifications
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-[var(--ds-text)] sm:text-4xl">
          In-Process Bytecode &amp; Middleware Architecture
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--ds-text-subtle)]">
          Argus replaces blind external packet sniffers and brittle proxies with deep, single-seam
          Runtime Sensors inside JVM and ASGI processes.
        </p>
      </div>

      {/* ADR 0001 Comparison Matrix */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="ds-card min-w-0 rounded-2xl p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400">
            <XCircle className="h-4 w-4 shrink-0" /> External Proxies &amp; eBPF Sniffers
          </div>
          <ul className="mt-4 space-y-3 text-sm text-[var(--ds-text-subtle)]">
            <li className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
              <span className="min-w-0 break-words">
                Cannot reliably separate <code className="font-mono">/users/1234</code> from static
                routes without brittle URL clustering heuristics.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
              <span className="min-w-0 break-words">
                Blind to in-memory SecurityContext principals, Spring{' '}
                <code className="font-mono">@PreAuthorize</code> roles, and BOLA/IDOR ownership.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
              <span className="min-w-0 break-words">
                Requires complex TLS MITM proxy injection or kernel uprobes to inspect encrypted
                payloads.
              </span>
            </li>
          </ul>
        </div>

        <div className="ds-card min-w-0 rounded-2xl border-emerald-500/30 p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Argus In-Process Runtime Sensors
          </div>
          <ul className="mt-4 space-y-3 text-sm text-[var(--ds-text-subtle)]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="min-w-0 break-words">
                Reads framework-native Route Templates (
                <code className="font-mono">bestMatchingPattern</code> /{' '}
                <code className="font-mono">route.path_format</code>) with zero false positives.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="min-w-0 break-words">
                Inspects HTTP payloads post-TLS alongside authenticated principals and AI Tool
                Caller headers.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="min-w-0 break-words">
                Offloads telemetry over bounded non-blocking buffers exclusively to local loopback (
                <code className="font-mono">127.0.0.1:4319</code>).
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Java 21 vs Python 3.11+ Dual Sensor Architecture */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="ds-card rounded-3xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-orange-500/15 px-2.5 py-1 font-mono text-xs font-bold text-orange-400">
              Spec 0001 · Java 21 LTS
            </span>
            <span className="font-mono text-xs text-[var(--ds-text-muted)]">
              argus-agent + argus-core
            </span>
          </div>
          <h2 className="mt-3 font-display text-xl font-bold text-[var(--ds-text)]">
            Spring Boot 3 ByteBuddy Sensor
          </h2>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">ArgusAgent &amp; DispatcherServletAdvice</strong>
              <p className="mt-1">
                Intercepts <code className="font-mono">DispatcherServlet.doDispatch(req, res)</code> via{' '}
                <code className="font-mono">@Advice.OnMethodEnter</code> and{' '}
                <code className="font-mono">OnMethodExit(suppress = Throwable.class)</code>.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">LockFreeRingBuffer (16,384 slots)</strong>
              <p className="mt-1">
                Multi-producer CAS <code className="font-mono">AtomicLong</code> tail cursor +{' '}
                <code className="font-mono">LongAdder</code> drop accounting. Shaded into{' '}
                <code className="font-mono">io.argus.agent.shadow.*</code> to avoid classpath conflicts.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">DefaultPayloadInspector &amp; LoopbackCollectorExporter</strong>
              <p className="mt-1">
                Detects Stripe, AWS, and JWT secrets at line rate, synthesizes OpenAPI JSON schema,
                and ships batches of up to 100 events every 50 ms on a daemon thread.
              </p>
            </div>
          </div>
        </div>

        <div className="ds-card rounded-3xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-bold text-sky-400">
              Spec 0002 · Python 3.11+
            </span>
            <span className="font-mono text-xs text-[var(--ds-text-muted)]">
              argus-python
            </span>
          </div>
          <h2 className="mt-3 font-display text-xl font-bold text-[var(--ds-text)]">
            Pure ASGI 3.0 Runtime Sensor
          </h2>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">ArgusASGIMiddleware &amp; SensorConfig</strong>
              <p className="mt-1">
                Wraps FastAPI/Starlette <code className="font-mono">receive/send</code> streams, handles
                path converters &amp; <code className="font-mono">Mount</code> routes, skips binary/compressed bodies, and records HTTP 499 disconnects.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">TelemetryBuffer &amp; LoopbackExporter</strong>
              <p className="mt-1">
                Non-waiting <code className="font-mono">acquire(blocking=False)</code> with 16,384 slots &amp; 64 MiB byte cap, pooled{' '}
                <code className="font-mono">httpx.AsyncClient(trust_env=False)</code>, and 100 ms idle-skipping flush loop.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <strong className="font-mono text-[var(--ds-text)]">PrivacyPolicy, Scanners &amp; SchemaAccumulator</strong>
              <p className="mt-1">
                Redacts credential headers, pseudonymizes principals, runs Secret/Luhn/Entropy scans,
                and merges JSON schemas commutatively at 43,803 ops/sec.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 14-Field Wire Schema Explorer */}
      <section className="ds-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ds-accent-cyan)]">
              <Terminal className="h-4 w-4" /> Canonical Wire Contract
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[var(--ds-text)]">
              14-Field TelemetryEvent Schema
            </h2>
            <p className="mt-1 text-sm text-[var(--ds-text-subtle)]">
              Both Java 21 and Python ASGI sensors emit identical structured events to the local
              Collector. Click any field below to inspect its contract.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-7">
            {WIRE_FIELDS.map((field) => {
              const active = selectedField.idx === field.idx
              return (
                <button
                  key={field.idx}
                  onClick={() => setSelectedField(field)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-[#1868DB] bg-[#1868DB]/15'
                      : 'border-[var(--ds-border)] bg-[var(--ds-surface)] hover:bg-[var(--ds-surface-hover)]'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="mr-2 font-mono text-[10px] text-[var(--ds-text-muted)]">
                      #{String(field.idx).padStart(2, '0')}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[var(--ds-text)]">
                      {field.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--ds-accent-cyan)]">
                    {field.type}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex min-w-0 flex-col justify-between space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#1868DB]/40 bg-[#1868DB]/10 p-4">
              <div className="font-mono text-xs font-bold text-[var(--ds-brand-bright)]">
                Field #{selectedField.idx} · {selectedField.name} ({selectedField.type})
              </div>
              <p className="mt-1.5 text-sm text-[var(--ds-text)]">{selectedField.desc}</p>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
              {WIRE_SCHEMA_JSON}
            </pre>
          </div>
        </div>
      </section>

      {/* Interactive Fail-Safe CircuitBreaker State Machine */}
      <section className="ds-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ds-accent-emerald)]">
              <ShieldCheck className="h-4 w-4" /> Fail-Safe Invariants
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[var(--ds-text)]">
              CircuitBreaker State Machine (BYPASS_MODE)
            </h2>
          </div>

          <div className="flex gap-2">
            {(['CLOSED', 'OPEN', 'HALF_OPEN'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setCbState(s)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold transition ${
                  cbState === s
                    ? 'bg-[#1868DB] text-white'
                    : 'border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-text-subtle)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div
            className={`rounded-2xl border p-4 transition ${
              cbState === 'CLOSED'
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-[var(--ds-border)] bg-[var(--ds-surface)] opacity-60'
            }`}
          >
            <div className="font-mono text-xs font-bold text-emerald-400">1. CLOSED (Normal)</div>
            <p className="mt-1.5 text-xs text-[var(--ds-text-subtle)]">
              Drains up to 100 Telemetry Events per batch every 100 ms over loopback HTTP/UDS.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 transition ${
              cbState === 'OPEN'
                ? 'border-red-500 bg-red-500/10'
                : 'border-[var(--ds-border)] bg-[var(--ds-surface)] opacity-60'
            }`}
          >
            <div className="font-mono text-xs font-bold text-red-400">
              2. OPEN (50 Failures → 60s Bypass)
            </div>
            <p className="mt-1.5 text-xs text-[var(--ds-text-subtle)]">
              Pauses export attempts for 60 seconds without draining buffered events or blocking host
              requests.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 transition ${
              cbState === 'HALF_OPEN'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-[var(--ds-border)] bg-[var(--ds-surface)] opacity-60'
            }`}
          >
            <div className="font-mono text-xs font-bold text-amber-400">
              3. HALF_OPEN (Recovery Probe)
            </div>
            <p className="mt-1.5 text-xs text-[var(--ds-text-subtle)]">
              Sends 1 probe batch after cooldown. Success resets to CLOSED; failure re-arms 60s
              bypass.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ds-border)] pt-4">
          <div className="flex items-center gap-2 text-xs text-[var(--ds-text-subtle)]">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              <code className="font-mono">is_loopback_url()</code> rejects non-loopback collectors;{' '}
              <code className="font-mono">trust_env=False</code> blocks proxy exfiltration.
            </span>
          </div>
          <button
            onClick={() => onNavigate('playground')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ds-brand-bright)] hover:underline"
          >
            Simulate Outage in Sandbox <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  )
}
