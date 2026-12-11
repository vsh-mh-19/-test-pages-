import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Download,
  FileCode2,
  GitCompare,
  Lock,
  Network,
  RefreshCw,
  Send,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react'
import {
  ArgusClientEngine,
  DEFAULT_COMMITTED_CONTRACT,
  SCENARIO_PRESETS,
  type ScenarioPreset,
} from '../engine/simulator'
import type {
  EndpointNodeData,
  PrivacyMode,
  RuntimeKind,
  Severity,
} from '../types/argus'
import { EndpointDrawer } from './EndpointDrawer'
import { TopologyGraph } from './TopologyGraph'

interface PlaygroundPageProps {
  injectedPayload?: string | null
  onConsumeInjectedPayload?: () => void
}

type SandboxTab = 'topology' | 'alerts' | 'openapi' | 'wire'

const SEVERITY_BADGE: Record<Severity, string> = {
  CRITICAL: 'bg-red-500/20 text-red-400 ring-1 ring-red-500/40',
  HIGH: 'bg-orange-500/20 text-orange-400 ring-1 ring-orange-500/40',
  MEDIUM: 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40',
  LOW: 'bg-slate-500/20 text-slate-300',
}

export function PlaygroundPage({
  injectedPayload,
  onConsumeInjectedPayload,
}: PlaygroundPageProps) {
  const engineRef = useRef<ArgusClientEngine | null>(null)
  if (!engineRef.current) {
    engineRef.current = new ArgusClientEngine()
  }
  const engine = engineRef.current

  const [, setTick] = useState(0)
  const refresh = () => setTick((t) => t + 1)

  const [tab, setTab] = useState<SandboxTab>('topology')
  const [collectorOnline, setCollectorOnline] = useState(true)
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>('standard')
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointNodeData | null>(null)
  const [severityFilter, setSeverityFilter] = useState<'ALL' | Severity>('ALL')
  const [copiedSpec, setCopiedSpec] = useState(false)

  // Custom transaction builder state
  const [service, setService] = useState('orders-python-service')
  const [runtime, setRuntime] = useState<RuntimeKind>('python-asgi')
  const [method, setMethod] = useState('POST')
  const [routeTemplate, setRouteTemplate] = useState('/api/v1/checkout/session')
  const [path, setPath] = useState('/api/v1/checkout/sess_7721')
  const [status, setStatus] = useState(200)
  const [toolCaller, setToolCaller] = useState('Claude Tool Caller')
  const [principalId, setPrincipalId] = useState('usr_vansh')
  const [requestPayload, setRequestPayload] = useState('{"plan":"enterprise","seats":12}')
  const [responsePayload, setResponsePayload] = useState(
    JSON.stringify(
      {
        sessionId: 'sess_7721',
        stripeKey: 'sk' + '_live_dummy_test_sample_token_998124',
        receiptEmail: 'founder@argus-local.dev',
      },
      null,
      2,
    ),
  )

  // Committed Contract editor state
  const [contractText, setContractText] = useState(
    JSON.stringify(DEFAULT_COMMITTED_CONTRACT, null, 2),
  )
  const [contractMessage, setContractMessage] = useState<string | null>(null)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  useEffect(() => {
    if (injectedPayload) {
      setResponsePayload(injectedPayload)
      setRouteTemplate('/api/v1/custom/inspect')
      setPath('/api/v1/custom/inspect')
      setMethod('POST')
      setStatusNotice('Loaded your custom payload into the Transaction Injector below — click Capture Transaction!')
      onConsumeInjectedPayload?.()
    }
  }, [injectedPayload, onConsumeInjectedPayload])

  const topology = engine.getTopology()
  const ringSnap = engine.getRingBufferSnapshot()
  const openApiSpec = useMemo(() => engine.getOpenApiSpec(), [engine, topology.endpoints])

  const handleTogglePrivacy = (mode: PrivacyMode) => {
    setPrivacyMode(mode)
    engine.setPrivacyMode(mode)
    setStatusNotice(
      mode === 'minimal'
        ? 'PrivacyPolicy.minimal() active: request/response bodies omitted, principals pseudonymized (p:<12hex>).'
        : 'PrivacyPolicy.standard() active: bodies captured locally, Authorization/Cookie headers [REDACTED].',
    )
    refresh()
  }

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setService(preset.service)
    setRuntime(preset.runtime)
    setMethod(preset.method)
    setRouteTemplate(preset.routeTemplate)
    setPath(preset.path)
    setStatus(preset.status)
    setToolCaller(preset.toolCaller ?? '')
    setPrincipalId(preset.principalId)
    setRequestPayload(preset.requestPayload)
    setResponsePayload(preset.responsePayload)

    const res = engine.ingestPreset(preset, { collectorOnline })
    setStatusNotice(
      res.accepted
        ? collectorOnline
          ? `Captured ${preset.method} ${preset.routeTemplate} (${res.findingsCount} leak(s) detected).`
          : `Buffered in Ring Buffer (${engine.getRingBufferSnapshot().size}/${ringSnap.capacity}) while Collector offline.`
        : 'Ring Buffer saturated! Event dropped atomically without blocking request thread.',
    )
    refresh()
  }

  const handleCaptureCustom = () => {
    const res = engine.ingestTransaction(
      {
        service,
        runtime,
        method,
        routeTemplate,
        path,
        status,
        principalId,
        roles: ['USER'],
        toolCaller: toolCaller || undefined,
        requestHeaders: {
          'content-type': 'application/json',
          authorization: 'Bearer synth-jwt-header',
          ...(toolCaller ? { 'x-tool-caller': toolCaller } : {}),
        },
        requestPayload,
        responsePayload,
      },
      { collectorOnline },
    )
    setStatusNotice(
      res.accepted
        ? collectorOnline
          ? `Captured ${method} ${routeTemplate} -> Topology & OpenAPI updated (${res.findingsCount} leak(s)).`
          : `Queued in Ring Buffer (Collector offline, circuit ${engine.circuitState}).`
        : 'Buffer saturated — event dropped via atomic counter.',
    )
    refresh()
  }

  const handleBurst = (count: number) => {
    const res = engine.simulateBurst(count, collectorOnline)
    setStatusNotice(
      `Burst of ${count} requests: ${res.published} accepted into Ring Buffer, ${res.dropped} dropped atomically (0 ms request blocking).`,
    )
    refresh()
  }

  const handleToggleCollector = (online: boolean) => {
    setCollectorOnline(online)
    if (online) {
      engine.drainBuffer()
      setStatusNotice('Collector recovered at 127.0.0.1:4319 — buffered events drained, CircuitBreaker CLOSED.')
    } else {
      setStatusNotice('Simulated Collector outage — exporter failures will trip CircuitBreaker to OPEN (BYPASS_MODE).')
    }
    refresh()
  }

  const handleCopySpec = async () => {
    await navigator.clipboard.writeText(JSON.stringify(openApiSpec, null, 2))
    setCopiedSpec(true)
    setTimeout(() => setCopiedSpec(false), 1800)
  }

  const handleDownloadSpec = () => {
    const blob = new Blob([JSON.stringify(openApiSpec, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'argus-living-openapi-3.1.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleApplyContract = () => {
    try {
      const parsed = JSON.parse(contractText) as Record<string, unknown>
      engine.setCommittedContract(parsed)
      setContractMessage('Committed OpenAPI Contract updated — Shadow Endpoints and Drift recalculated.')
      refresh()
    } catch {
      setContractMessage('Invalid JSON in Committed Contract editor.')
    }
  }

  const visibleAlerts = engine.alerts.filter((a) =>
    severityFilter === 'ALL' ? true : a.severity === severityFilter,
  )

  const ringSegments = 16
  const filledSegments = Math.min(
    ringSegments,
    Math.ceil((ringSnap.size / Math.max(1, ringSnap.capacity)) * ringSegments),
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8">
      {/* Header & strict GitHub Pages client-side badge */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            <Lock className="h-3.5 w-3.5" />
            100% Browser-Side Engine · Zero Server Dependency (GitHub Pages Safe)
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[var(--ds-text)]">
            Interactive Argus Runtime Sandbox
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ds-text-subtle)]">
            Fire live simulated HTTP transactions, test Shannon entropy &amp; Luhn PII scanners,
            saturate the bounded Ring Buffer, trip the Circuit Breaker, and diff living OpenAPI 3.1
            Contracts.
          </p>
        </div>

        <button
          onClick={() => {
            engine.reset(true)
            setCollectorOnline(true)
            setPrivacyMode('standard')
            setSelectedEndpoint(null)
            setStatusNotice('Sandbox reset to baseline Spring Boot + FastAPI telemetry.')
            refresh()
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ds-border-bold)] bg-[var(--ds-surface-raised)] px-3.5 py-2 text-xs font-semibold text-[var(--ds-text)] hover:bg-[var(--ds-surface-hover)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reset Sandbox
        </button>
      </div>

      {statusNotice && (
        <div className="rounded-xl border border-[#1868DB]/40 bg-[#1868DB]/10 px-4 py-2.5 text-xs font-medium text-[var(--ds-text)]">
          {statusNotice}
        </div>
      )}

      {/* KPI Summary Bar */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="ds-card rounded-2xl p-4">
          <div className="text-xs text-[var(--ds-text-muted)]">Active Endpoints</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--ds-text)]">
            {topology.kpis.active_endpoints}
          </div>
        </div>
        <div className="ds-card rounded-2xl p-4">
          <div className="text-xs text-[var(--ds-text-muted)]">Shadow Endpoints</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
            {topology.kpis.shadow_endpoints}
          </div>
        </div>
        <div className="ds-card rounded-2xl p-4">
          <div className="text-xs text-[var(--ds-text-muted)]">Contract Drift</div>
          <div className="mt-1 font-mono text-2xl font-bold text-orange-400">
            {topology.kpis.drift_endpoints}
          </div>
        </div>
        <div className="ds-card rounded-2xl p-4">
          <div className="text-xs text-[var(--ds-text-muted)]">Unmasked Leaks</div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-400">
            {topology.kpis.active_leaks}
          </div>
        </div>
        <div className="ds-card rounded-2xl p-4">
          <div className="text-xs text-[var(--ds-text-muted)]">p99 Overhead / Dropped</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {topology.kpis.p99_ms}ms{' '}
            <span className="text-sm font-normal text-[var(--ds-text-muted)]">
              / {ringSnap.droppedTotal}
            </span>
          </div>
        </div>
      </section>

      {/* Sensor, Ring Buffer & Circuit Breaker Control Deck */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="ds-card rounded-2xl p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              PrivacyPolicy Mode
            </span>
            <div className="inline-flex rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] p-0.5">
              {(['standard', 'minimal'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => handleTogglePrivacy(m)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition ${
                    privacyMode === m
                      ? 'bg-[#1868DB] text-white'
                      : 'text-[var(--ds-text-subtle)] hover:text-[var(--ds-text)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--ds-text-subtle)]">
            {privacyMode === 'minimal'
              ? 'Metadata-only: bodies dropped (""), allowlisted headers only, principals hashed to p:<12hex>.'
              : 'Standard: bodies captured locally up to 64 KB; Authorization, Cookie & API keys [REDACTED].'}
          </p>
        </div>

        <div className="ds-card rounded-2xl p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[var(--ds-brand-bright)]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
                Ring Buffer ({ringSnap.size}/{ringSnap.capacity} slots)
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                  ringSnap.circuitState === 'CLOSED'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : ringSnap.circuitState === 'OPEN'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                Circuit: {ringSnap.circuitState}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => handleToggleCollector(!collectorOnline)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  collectorOnline
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                    : 'border-red-500/40 bg-red-500/15 text-red-400'
                }`}
              >
                {collectorOnline ? 'Collector: Online' : 'Collector: Offline (Recover)'}
              </button>
              <button
                onClick={() => handleBurst(25)}
                className="rounded-lg border border-[var(--ds-border-bold)] bg-[var(--ds-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ds-text)] hover:bg-[var(--ds-surface-hover)]"
              >
                Burst 25x
              </button>
              <button
                onClick={() => handleBurst(100)}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-400 hover:bg-amber-500/25"
              >
                Saturate 100x
              </button>
            </div>
          </div>

          {/* 16-slot visual ring buffer gauge */}
          <div className="mt-3 grid grid-cols-16 gap-1">
            {Array.from({ length: ringSegments }).map((_, idx) => {
              const active = idx < filledSegments
              return (
                <div
                  key={idx}
                  className={`h-2.5 rounded-xs transition-all ${
                    active
                      ? ringSnap.droppedTotal > 0 && idx >= 12
                        ? 'bg-red-500'
                        : 'bg-sky-400'
                      : 'bg-[var(--ds-surface)] ring-1 ring-[var(--ds-border)]'
                  }`}
                />
              )
            })}
          </div>

          <div className="mt-2 flex flex-wrap justify-between font-mono text-[11px] text-[var(--ds-text-muted)]">
            <span>Published: {ringSnap.publishedTotal}</span>
            <span>Exported: {ringSnap.exportedTotal}</span>
            <span className={ringSnap.droppedTotal > 0 ? 'text-amber-400' : ''}>
              Dropped (zero-blocking): {ringSnap.droppedTotal}
            </span>
          </div>
        </div>
      </section>

      {/* Main Split: Left Transaction Injector + Right Multi-Tab Workbench */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Transaction Injector */}
        <aside className="ds-card h-fit min-w-0 rounded-2xl p-5 xl:col-span-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--ds-text)]">
            <Zap className="h-4 w-4 text-[var(--ds-accent-cyan)]" />
            Simulate HTTP Transaction
          </div>
          <p className="mt-1 text-xs text-[var(--ds-text-subtle)]">
            Click a preset or customize the request/response below to observe real-time sensor
            capture.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2">
            {SCENARIO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handleApplyPreset(preset)}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-2 text-left transition hover:border-[var(--ds-border-bold)] hover:bg-[var(--ds-surface-hover)]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--ds-text)]">
                    {preset.label}
                  </div>
                  <div className="truncate font-mono text-[10px] text-[var(--ds-text-muted)]">
                    {preset.method} {preset.routeTemplate}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    preset.badge === 'CRITICAL' || preset.badge === 'HIGH'
                      ? 'bg-red-500/20 text-red-400'
                      : preset.badge === 'DRIFT'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {preset.badge}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3 border-t border-[var(--ds-border)] pt-4 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">Service</span>
                <input
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ds-text)]"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">Runtime</span>
                <select
                  value={runtime}
                  onChange={(e) => setRuntime(e.target.value as RuntimeKind)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-1.5 font-mono text-xs text-[var(--ds-text)]"
                >
                  <option value="python-asgi">python-asgi</option>
                  <option value="java-21-bytebuddy">java-21-bytebuddy</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">Method</span>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-1.5 font-mono text-xs text-[var(--ds-text)]"
                >
                  <option>GET</option>
                  <option>POST</option>
                  <option>PUT</option>
                  <option>DELETE</option>
                </select>
              </label>
              <label className="block col-span-2">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">
                  Route Template
                </span>
                <input
                  value={routeTemplate}
                  onChange={(e) => setRouteTemplate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ds-text)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block col-span-2">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">
                  Tool Caller
                </span>
                <select
                  value={toolCaller}
                  onChange={(e) => setToolCaller(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-1.5 text-xs text-[var(--ds-text)]"
                >
                  <option value="">Direct Client (None)</option>
                  <option value="Claude Tool Caller">Claude Tool Caller</option>
                  <option value="OpenAI Tool Caller">OpenAI Tool Caller</option>
                  <option value="DeepSeek Tool Caller">DeepSeek Tool Caller</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">Status</span>
                <input
                  type="number"
                  value={status}
                  onChange={(e) => setStatus(Number(e.target.value) || 200)}
                  className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ds-text)]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-medium text-[var(--ds-text-muted)]">
                Response Body (JSON)
              </span>
              <textarea
                rows={4}
                value={responsePayload}
                onChange={(e) => setResponsePayload(e.target.value)}
                spellCheck={false}
                className="mt-1 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-2.5 font-mono text-[11px] text-slate-200"
              />
            </label>

            <button
              onClick={handleCaptureCustom}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1868DB] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1558BC]"
            >
              <Send className="h-3.5 w-3.5" />
              Capture Transaction
            </button>
          </div>
        </aside>

        {/* Right: Tabbed Workbench */}
        <div className="min-w-0 space-y-4 xl:col-span-8">
          <nav className="flex flex-wrap items-center gap-2 border-b border-[var(--ds-border)] pb-3">
            {(
              [
                ['topology', 'Topology Graph', Activity],
                ['alerts', `Leak & Drift Alerts (${engine.alerts.length})`, ShieldAlert],
                ['openapi', 'Living OpenAPI 3.1', FileCode2],
                ['wire', `14-Field Wire Events (${engine.eventLog.length})`, Terminal],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === id
                    ? 'bg-[#1868DB]/20 text-[var(--ds-brand-bright)] ring-1 ring-[#1868DB]/40'
                    : 'text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>

          {tab === 'topology' && (
            <TopologyGraph topology={topology} onSelectEndpoint={setSelectedEndpoint} />
          )}

          {tab === 'alerts' && (
            <div className="ds-card overflow-hidden rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border)] px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ds-text)]">
                  <ShieldAlert className="h-4 w-4 text-red-400" />
                  Live Secret &amp; PII Leak Alerts ({visibleAlerts.length})
                </div>
                <div className="flex items-center gap-1">
                  {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((sev) => (
                    <button
                      key={sev}
                      onClick={() => setSeverityFilter(sev)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        severityFilter === sev
                          ? 'bg-[#1868DB]/20 text-[var(--ds-brand-bright)]'
                          : 'text-[var(--ds-text-muted)] hover:bg-[var(--ds-surface-hover)]'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              {visibleAlerts.length === 0 ? (
                <div className="p-10 text-center text-sm text-[var(--ds-text-muted)]">
                  No leaks matching this severity filter. Try switching PrivacyPolicy to standard or
                  triggering a leaky preset.
                </div>
              ) : (
                <div className="max-h-[480px] divide-y divide-[var(--ds-border)] overflow-y-auto">
                  {visibleAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--ds-surface-hover)]/40"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${SEVERITY_BADGE[alert.severity]}`}
                          >
                            {alert.severity}
                          </span>
                          <span className="rounded bg-[var(--ds-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--ds-text-subtle)]">
                            {alert.category}
                          </span>
                          <span className="text-sm font-semibold text-[var(--ds-text)]">
                            {alert.description}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ds-text-muted)]">
                          <span>{alert.endpoint}</span>
                          <span>•</span>
                          <span className="text-red-400">Masked: {alert.matched_sample}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const match = topology.endpoints.find(
                            (e) => e.endpoint === alert.endpoint,
                          )
                          setTab('topology')
                          if (match) setSelectedEndpoint(match)
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ds-border-bold)] px-2.5 py-1.5 text-xs font-medium text-[var(--ds-text)] hover:bg-[var(--ds-surface-hover)]"
                      >
                        Inspect Node <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'openapi' && (
            <div className="space-y-4">
              <div className="ds-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ds-border)] px-4 py-3">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--ds-text)]">
                      Living OpenAPI 3.1 Contract
                    </h2>
                    <p className="text-xs text-[var(--ds-text-subtle)]">
                      Synthesized deterministically from observed Endpoints, status codes, and
                      merged Payload Schemas.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopySpec}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ds-border-bold)] px-3 py-1.5 text-xs font-medium text-[var(--ds-text)] hover:bg-[var(--ds-surface-hover)]"
                    >
                      {copiedSpec ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedSpec ? 'Copied' : 'Copy JSON'}
                    </button>
                    <button
                      onClick={handleDownloadSpec}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1868DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1558BC]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download openapi.json
                    </button>
                  </div>
                </div>
                <pre className="max-h-[340px] overflow-auto bg-[var(--ds-code-bg)] p-4 font-mono text-xs text-emerald-300">
                  {JSON.stringify(openApiSpec, null, 2)}
                </pre>
              </div>

              <div className="ds-card rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                    <GitCompare className="h-4 w-4" />
                    Committed Contract Comparator (Shadow &amp; Drift Detection)
                  </div>
                  <button
                    onClick={handleApplyContract}
                    className="rounded-lg bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/40 hover:bg-amber-500/30"
                  >
                    Evaluate Contract Drift
                  </button>
                </div>
                {contractMessage && (
                  <p className="mt-2 text-xs text-sky-400">{contractMessage}</p>
                )}
                <textarea
                  rows={7}
                  value={contractText}
                  onChange={(e) => setContractText(e.target.value)}
                  spellCheck={false}
                  className="mt-3 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-3 font-mono text-[11px] text-slate-300"
                />
              </div>
            </div>
          )}

          {tab === 'wire' && (
            <div className="ds-card overflow-hidden rounded-2xl">
              <div className="border-b border-[var(--ds-border)] px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--ds-text)]">
                  <Network className="h-4 w-4 text-[var(--ds-accent-cyan)]" />
                  Canonical 14-Field TelemetryEvent Stream
                </div>
                <p className="mt-0.5 text-xs text-[var(--ds-text-subtle)]">
                  Matches docs/spec/0001-java-runtime-sensor.md and 0002-python-runtime-sensor.md.
                </p>
              </div>
              <div className="max-h-[480px] divide-y divide-[var(--ds-border)] overflow-y-auto">
                {engine.eventLog.map((evt) => (
                  <div key={evt.event_id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="rounded bg-[#1868DB]/20 px-2 py-0.5 font-bold text-[var(--ds-brand-bright)]">
                          {evt.http_method}
                        </span>
                        <span className="font-semibold text-[var(--ds-text)]">
                          {evt.route_template}
                        </span>
                        <span className="text-[var(--ds-text-muted)]">({evt.path})</span>
                      </div>
                      <span className="font-mono text-[11px] text-emerald-400">
                        {evt.response_status} · {(evt.duration_nanos / 1_000_000).toFixed(2)} ms
                      </span>
                    </div>
                    <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-2.5 font-mono text-[11px] text-slate-300">
                      {JSON.stringify(
                        {
                          event_id: evt.event_id,
                          principal_id: evt.principal_id || '(anonymous)',
                          roles: evt.roles,
                          request_headers: evt.request_headers,
                          payload_truncated: evt.payload_truncated,
                        },
                        null,
                        2,
                      )}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <EndpointDrawer
        endpoint={selectedEndpoint}
        alerts={engine.alerts}
        onClose={() => setSelectedEndpoint(null)}
      />
    </div>
  )
}
