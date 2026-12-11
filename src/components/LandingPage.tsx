import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  GitBranch,
  Layers,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react'
import { inspectPayloadText } from '../engine/scanners'
import type { RouteId } from './CommandPalette'

interface LandingPageProps {
  onNavigate: (route: RouteId) => void
  onTestPayloadInSandbox: (payload: string) => void
}

type PersonaKey = 'java' | 'python' | 'agents'

const PERSONA_DATA: Record<
  PersonaKey,
  {
    label: string
    summary: string
    cards: {
      eyebrow: string
      title: string
      metric: string
      detail: string
      accent: 'sky' | 'emerald' | 'red' | 'amber' | 'purple'
      codePreview: string
      targetRoute: RouteId
    }[]
  }
> = {
  java: {
    label: 'Spring Boot 3 teams',
    summary: 'ByteBuddy bytecode hooks into DispatcherServlet.doDispatch with shaded isolation.',
    cards: [
      {
        eyebrow: 'ByteBuddy Advice',
        title: 'Zero-regex Route Templates',
        metric: '/orders/{orderId}',
        detail: 'Reads HandlerMapping.bestMatchingPattern directly inside Tomcat/Netty threads.',
        accent: 'sky',
        codePreview: 'GET /api/v1/orders/ord_998124 → /api/v1/orders/{orderId}',
        targetRoute: 'architecture',
      },
      {
        eyebrow: 'CAS Ring Buffer',
        title: '16,384-slot Lock-Free Queue',
        metric: '0ms Block',
        detail: 'Saturated buffers increment atomic droppedCount; request threads never stall.',
        accent: 'emerald',
        codePreview: 'TelemetryRingBuffer.create(16384).offer(tx)',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'Secret Trap',
        title: 'Sub-millisecond Leak Catch',
        metric: 'CRITICAL',
        detail: 'DefaultPayloadInspector catches unmasked Stripe, AWS & JWT tokens before egress.',
        accent: 'red',
        codePreview: 'sk_live_...8124 masked in findings',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'Shaded Agent',
        title: 'Zero Dependency Clashes',
        metric: 'Java 21 LTS',
        detail: 'Relocated to io.argus.agent.shadow.* with suppress = Throwable.class fail-safe.',
        accent: 'purple',
        codePreview: '-javaagent:argus-agent-0.1.0-SNAPSHOT.jar',
        targetRoute: 'docs',
      },
      {
        eyebrow: 'Living Contract',
        title: 'Drift & Shadow Detection',
        metric: 'OpenAPI 3.1',
        detail: 'Compares live controller traffic against committed service specs continuously.',
        accent: 'amber',
        codePreview: 'SHADOW: GET /api/v1/internal/dump',
        targetRoute: 'playground',
      },
    ],
  },
  python: {
    label: 'FastAPI / ASGI teams',
    summary: 'Pure ASGI 3.0 middleware capturing path_format templates with +0.11ms in-process p50.',
    cards: [
      {
        eyebrow: 'ASGI 3.0 Sensor',
        title: 'In-Process ASGI Latency',
        metric: '44.95 µs',
        detail: 'Single-pass header sanitization and lazy chunk capture with 64 KB cap.',
        accent: 'emerald',
        codePreview: 'app.add_middleware(ArgusASGIMiddleware)',
        targetRoute: 'benchmarks',
      },
      {
        eyebrow: 'Privacy Engine',
        title: 'Standard & Minimal Modes',
        metric: 'p:a9f3c210',
        detail: 'Automatic Authorization/Cookie [REDACTED] + SHA-256 principal pseudonyms.',
        accent: 'sky',
        codePreview: 'PrivacyPolicy.minimal() // bodies omitted',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'PII + Entropy',
        title: 'Luhn & Shannon Scanners',
        metric: '5,580 /s',
        detail: 'Detects Luhn cards, SSN, Indian PAN/Aadhaar, and >=4.3-bit random secrets.',
        accent: 'red',
        codePreview: 'Shannon entropy: 4.91 bits/char (HIGH)',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'Schema Merger',
        title: 'Commutative AST Synthesizer',
        metric: '43,803 /s',
        detail: 'Widens integer + number, tracks required intersections, skips truncated JSON.',
        accent: 'purple',
        codePreview: 'SchemaAccumulator.observe(payload)',
        targetRoute: 'architecture',
      },
      {
        eyebrow: '10-Min Stability',
        title: 'Zero Unbounded Growth',
        metric: '80,477 reqs',
        detail: '610.07s continuous Uvicorn run with 0 failures & 0 dropped events.',
        accent: 'amber',
        codePreview: 'accounting_delta = 0 · tasks_remaining = []',
        targetRoute: 'benchmarks',
      },
    ],
  },
  agents: {
    label: 'AI Tool Caller teams',
    summary: 'Tracks Claude, GPT & DeepSeek tool invocations alongside SecurityContext and object IDs.',
    cards: [
      {
        eyebrow: 'Tool Caller Graph',
        title: 'Autonomous Client Visibility',
        metric: 'Claude / GPT',
        detail: 'Maps x-tool-caller and User-Agent paths across internal microservice endpoints.',
        accent: 'purple',
        codePreview: 'Claude Tool Caller → orders-service → /orders/{id}',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'BOLA / IDOR Lens',
        title: 'Principal + Object Context',
        metric: 'OWASP #1',
        detail: 'Correlates authenticated principal IDs and roles with parameterized route IDs.',
        accent: 'amber',
        codePreview: 'principal: usr_alice · roles: [USER, BUYER]',
        targetRoute: 'architecture',
      },
      {
        eyebrow: 'Egress Guard',
        title: 'Stop Secret Tool Leaks',
        metric: 'Local-First',
        detail: 'Catches cleartext keys before external LLM tool callers ingest them into context.',
        accent: 'red',
        codePreview: 'Blocked alert: Stripe API Key in response body',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'Shadow Endpoints',
        title: 'Catch Rogue Debug Routes',
        metric: 'Instant Flag',
        detail: 'Flags AI calls hitting undocumented endpoints missing from committed Contracts.',
        accent: 'sky',
        codePreview: 'GET /api/v1/internal/dump [SHADOW]',
        targetRoute: 'playground',
      },
      {
        eyebrow: 'Zero Cloud Egression',
        title: 'Strict Loopback Isolation',
        metric: '127.0.0.1',
        detail: 'Rejects remote collector URLs and ignores HTTP_PROXY/HTTPS_PROXY overrides.',
        accent: 'emerald',
        codePreview: 'is_loopback_url("127.0.0.1:4319") == True',
        targetRoute: 'docs',
      },
    ],
  },
}

const ACCENT_STYLES: Record<string, string> = {
  sky: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  red: 'border-red-500/30 bg-red-500/10 text-red-400',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  purple: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
}

const SAMPLE_PAYLOAD_SNIPPETS: { label: string; payload: string }[] = [
  {
    label: 'Leaky Stripe + Email',
    payload: JSON.stringify(
      {
        service: 'billing-vault',
        stripeKey: 'sk' + '_live_dummy_test_sample_token_998124',
        adminEmail: 'ops-admin@argus-local.dev',
      },
      null,
      2,
    ),
  },
  {
    label: 'Clean Order JSON',
    payload: JSON.stringify(
      {
        orderId: 'ord_998124',
        item: 'Enterprise Runtime License',
        price: 499.0,
        status: 'CONFIRMED',
      },
      null,
      2,
    ),
  },
  {
    label: 'Indian PAN + Luhn Card + Entropy',
    payload: JSON.stringify(
      {
        pan: 'ABCDE1234F',
        card: '4532-0151-1283-0366',
        secretToken: 'Xy9Km2Qp7Zr4Wt8Vb3Nc6Df1Gh5Jk0Mn',
      },
      null,
      2,
    ),
  },
]

export function LandingPage({ onNavigate, onTestPayloadInSandbox }: LandingPageProps) {
  const [persona, setPersona] = useState<PersonaKey>('java')
  const [livePayload, setLivePayload] = useState(SAMPLE_PAYLOAD_SNIPPETS[0].payload)
  const [activeAnatomyTag, setActiveAnatomyTag] = useState<
    'sensor' | 'buffer' | 'inspector' | 'contract'
  >('sensor')

  const liveReport = useMemo(() => inspectPayloadText(livePayload), [livePayload])
  const personaInfo = PERSONA_DATA[persona]

  const anatomyDetails = {
    sensor: {
      title: 'Runtime Sensor Seam (ByteBuddy / ASGI)',
      tag: 'io.argus.agent · argus_python',
      text: 'Injected directly inside DispatcherServlet.doDispatch (Java 21) and ASGI 3.0 call pipelines (Python 3.11+). Resolves true Route Templates after TLS termination with SecurityContextHolder and principal claims.',
    },
    buffer: {
      title: 'Bounded Lock-Free Ring Buffer',
      tag: '16,384 slots · Zero-Blocking',
      text: 'Wait-free CAS offer() in Java (229k+ ops/sec in Python buffer benchmark). Saturated slots drop via atomic counters so user request threads are never stalled.',
    },
    inspector: {
      title: 'Entropy, Secret & Luhn PII Inspector',
      tag: 'Shannon >= 4.3 bits · Redacted',
      text: 'Runs deterministic regex, Luhn card verification, and Shannon entropy filters locally. Masks sensitive values before emitting Telemetry Events or security alerts.',
    },
    contract: {
      title: 'Living OpenAPI 3.1 & Drift Engine',
      tag: 'Commutative AST Merger',
      text: 'Continuously merges observed request/response JSON schemas by status code and diffs against committed Contracts to surface Shadow Endpoints and breaking Contract Drift.',
    },
  }[activeAnatomyTag]

  return (
    <div className="relative overflow-hidden">
      {/* HERO SECTION: Webflow asymmetric typography + Atlassian dot grid & live multiplayer cursor pills */}
      <section className="ds-dot-grid relative border-b border-[var(--ds-border)] pb-16 pt-14 sm:pt-20">
        {/* Ambient radial cobalt + cyan glow */}
        <div
          className="pointer-events-none absolute -top-28 left-1/3 h-96 w-96 rounded-full opacity-25 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #1868DB 0%, transparent 70%)' }}
        />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          {/* Atlassian-inspired floating sensor presence pills */}
          <div className="mb-8 hidden items-center justify-between md:flex" aria-hidden="true">
            <div className="animate-float-a inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#1868DB] px-3 py-1 text-xs font-semibold text-white shadow-lg">
              <span className="h-2 w-2 rounded-full bg-cyan-300" />
              Java 21 ByteBuddy
            </div>

            <div className="animate-float-b rainbow-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold text-[var(--ds-text)] shadow-lg">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              Claude Tool Caller
            </div>

            <div className="animate-float-a inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-lg">
              <span className="h-2 w-2 rounded-full bg-emerald-200" />
              Python ASGI 3.0
            </div>
          </div>

          {/* Asymmetric Hero Header + Right Baseline Persona Switcher */}
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="min-w-0 lg:col-span-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--ds-border)] bg-[var(--ds-surface-raised)] px-3 py-1 text-xs font-medium text-[var(--ds-text-subtle)]">
                <Lock className="h-3.5 w-3.5 text-[var(--ds-accent-emerald)]" />
                <span>100% Local-First · Apache-2.0 · Zero Cloud Telemetry</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-[var(--ds-text)] sm:text-5xl lg:text-[56px]">
                Runtime security <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-[#38BDF8] via-[#1868DB] to-[#36B37E] bg-clip-text text-transparent">
                  inside
                </span>{' '}
                your app.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ds-text-subtle)] sm:text-lg">
                Argus attaches directly inside Java 21 Spring Boot and Python ASGI runtimes to map
                living OpenAPI 3.1 contracts, catch Shadow Endpoints, and mask Secret or PII leaks
                without blocking request threads.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onNavigate('playground')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1868DB] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-[#1558BC]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Launch Live Sandbox
                </button>
                <button
                  onClick={() => onNavigate('architecture')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--ds-border-bold)] bg-[var(--ds-surface-raised)] px-5 py-3 text-sm font-semibold text-[var(--ds-text)] transition hover:bg-[var(--ds-surface-hover)]"
                >
                  Explore Architecture
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Webflow-inspired right-aligned interactive inline persona selector */}
            <div className="lg:col-span-5 lg:pb-1">
              <div className="ds-card rounded-2xl p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--ds-text-subtle)]">
                  <span>What</span>
                  <div className="relative inline-block">
                    <select
                      aria-label="Select runtime audience"
                      value={persona}
                      onChange={(e) => setPersona(e.target.value as PersonaKey)}
                      className="appearance-none rounded-lg border border-[var(--ds-border-bold)] bg-[var(--ds-surface)] py-1.5 pl-3 pr-8 text-sm font-semibold text-[var(--ds-text)] focus:border-[#1868DB] focus:outline-none"
                    >
                      <option value="java">Spring Boot 3 teams</option>
                      <option value="python">FastAPI / ASGI teams</option>
                      <option value="agents">AI Tool Caller teams</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ds-text-muted)]" />
                  </div>
                  <span>get with Argus</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                  {personaInfo.summary}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-mono text-[var(--ds-text-muted)]">
                  <span className="rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-0.5">
                    127.0.0.1:4319
                  </span>
                  <span className="rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-0.5">
                    16,384 slots
                  </span>
                  <span className="rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-0.5">
                    14-field wire contract
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Webflow-style Interactive 5-Card Micro-Vignette Strip synced to Persona */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {personaInfo.cards.map((card) => (
              <button
                key={card.title}
                onClick={() => onNavigate(card.targetRoute)}
                className="ds-card ds-card-hover group flex flex-col justify-between rounded-2xl p-4 text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${ACCENT_STYLES[card.accent]}`}
                    >
                      {card.eyebrow}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--ds-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--ds-text)]" />
                  </div>
                  <div className="mt-3 font-mono text-lg font-bold text-[var(--ds-text)]">
                    {card.metric}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[var(--ds-text)]">{card.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                    {card.detail}
                  </p>
                </div>

                <div className="mt-4 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-code-bg)] px-2.5 py-2 font-mono text-[10px] leading-snug text-slate-300">
                  {card.codePreview}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED SPLIT CARD: Atlassian Protobox-inspired split surface + bespoke Hero Sentinel visual */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="ds-card overflow-hidden rounded-3xl">
          <div className="grid items-center lg:grid-cols-12">
            <div className="relative bg-[#070B14] lg:col-span-7">
              <img
                src="./images/hero-sentinel.jpg"
                alt="Argus in-process security prism inspecting live microservice data streams"
                className="h-full max-h-[440px] w-full object-cover"
              />
              <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[11px] font-medium text-cyan-300 backdrop-blur-md">
                  Post-TLS Plaintext
                </span>
                <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300 backdrop-blur-md">
                  Exact Route Template
                </span>
              </div>
            </div>

            <div className="p-7 sm:p-10 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-purple-400">
                ADR 0001 · Core Architecture
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold leading-tight text-[var(--ds-text)] sm:text-3xl">
                Why in-process sensors beat proxies and eBPF.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
                External WAFs and kernel sniffers only see raw URLs and encrypted sockets. Because
                Argus embeds inside your JVM or ASGI process, it reads framework route templates,
                authenticated principal IDs, and plaintext bodies simultaneously.
              </p>

              <div className="mt-6 space-y-2.5 text-xs">
                {[
                  'Resolves /orders/ord_998124 → /api/v1/orders/{orderId} with zero regex guessing',
                  'Correlates SecurityContextHolder / ASGI user & roles for BOLA/IDOR context',
                  'Strictly local loopback IPC (127.0.0.1:4319 / /tmp/argus.sock) — zero VPC egress',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2 text-[var(--ds-text-subtle)]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ds-accent-emerald)]" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigate('architecture')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ds-border-bold)] px-4 py-2 text-xs font-semibold text-[var(--ds-text)] transition hover:bg-[var(--ds-surface-hover)]"
                >
                  Read ADR 0001 & Wire Spec
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TWO-COLUMN BENTO VISUAL SHOWCASE: Ring Buffer & Entropy Shield */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ds-card ds-card-hover overflow-hidden rounded-3xl">
            <div className="relative h-60 bg-[#0B101D]">
              <img
                src="./images/ring-buffer-core.jpg"
                alt="16,384-slot lock-free ring buffer turbine visualization"
                className="h-full w-full object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full border border-sky-400/40 bg-black/70 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300 backdrop-blur-md">
                229,533 ops/s · Zero-Blocking
              </span>
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ds-brand-bright)]">
                <Cpu className="h-4 w-4" />
                Non-Blocking Telemetry Buffer
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--ds-text)]">
                Drops on saturation. Never blocks requests.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
                Java 21 uses lock-free CAS cursors (`LockFreeRingBuffer`) and Python uses a
                non-waiting mutex with a 64 MiB byte budget (`TelemetryBuffer`). If the Collector
                goes offline for 50 batches, `CircuitBreaker` transitions to `BYPASS_MODE` cleanly.
              </p>
            </div>
          </div>

          <div className="ds-card ds-card-hover overflow-hidden rounded-3xl">
            <div className="relative h-60 bg-[#0B101D]">
              <img
                src="./images/entropy-shield.jpg"
                alt="Hexagonal crystalline entropy and secret inspection shield"
                className="h-full w-full object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full border border-emerald-400/40 bg-black/70 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
                Secret + PII + Shannon Entropy
              </span>
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ds-accent-emerald)]">
                <ShieldAlert className="h-4 w-4" />
                Deterministic Inspection & Masking
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--ds-text)]">
                Zero LLM hallucinations in security alerts.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
                Combines high-confidence secret regexes (Stripe, AWS, GitHub, JWT, PEM, DB URIs),
                Luhn-verified payment card validation, Indian PAN/Aadhaar, US SSN, and Shannon
                entropy analysis. Raw secrets are masked before alerts ever render.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE LIVE PAYLOAD INSPECTOR WIDGET (Runs 100% locally in the browser) */}
      <section className="border-y border-[var(--ds-border)] bg-[var(--ds-surface-raised)]/50 py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1868DB]/15 px-3 py-1 text-xs font-bold text-[var(--ds-brand-bright)]">
                <Zap className="h-3.5 w-3.5" />
                Try Argus Right Here · Zero Backend Required
              </span>
              <h2 className="mt-3 font-display text-2xl font-bold text-[var(--ds-text)] sm:text-3xl">
                Interactive Payload Inspector & Schema Synthesizer
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ds-text-subtle)]">
                Paste any JSON payload below. Argus’s client-side TypeScript engine scans Secrets,
                PII, Shannon entropy, and infers an OpenAPI 3.1 schema in microseconds.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_PAYLOAD_SNIPPETS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => setLivePayload(sample.payload)}
                  className="rounded-lg border border-[var(--ds-border-bold)] bg-[var(--ds-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ds-text)] transition hover:bg-[var(--ds-surface-hover)]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="ds-card flex min-w-0 flex-col rounded-2xl p-4 lg:col-span-6">
              <div className="mb-2 flex items-center justify-between text-xs text-[var(--ds-text-muted)]">
                <span className="flex items-center gap-1.5 font-mono font-semibold text-[var(--ds-text)]">
                  <Terminal className="h-3.5 w-3.5 text-[var(--ds-accent-cyan)]" />
                  Observed HTTP Response Body
                </span>
                <span className="font-mono">{livePayload.length} bytes</span>
              </div>
              <textarea
                aria-label="JSON payload to inspect"
                value={livePayload}
                onChange={(e) => setLivePayload(e.target.value)}
                rows={10}
                spellCheck={false}
                className="w-full flex-1 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-4 font-mono text-xs leading-relaxed text-slate-200 focus:border-[#1868DB] focus:outline-none"
              />
            </div>

            <div className="ds-card flex min-w-0 flex-col justify-between rounded-2xl p-5 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        liveReport.hasLeaks
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {liveReport.hasLeaks
                        ? `${liveReport.findings.length} Leak(s) Trapped`
                        : 'Clean Payload'}
                    </span>
                    <span className="font-mono text-xs text-[var(--ds-text-muted)]">
                      Scan time: {(liveReport.scanTimeMicros / 1000).toFixed(2)} ms
                    </span>
                  </div>
                  <button
                    onClick={() => onTestPayloadInSandbox(livePayload)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ds-brand-bright)] hover:underline"
                  >
                    Inject into Topology Sandbox
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {liveReport.findings.length === 0 ? (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-400">
                      No secrets, PII, or high-entropy anomalies detected in this payload.
                    </div>
                  ) : (
                    liveReport.findings.map((f, idx) => (
                      <div
                        key={`${f.description}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="mr-2 rounded bg-red-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-300">
                            {f.severity}
                          </span>
                          <span className="font-semibold text-[var(--ds-text)]">
                            {f.description}
                          </span>
                        </div>
                        <div className="font-mono text-red-300">
                          {f.matchedSample}
                          {f.entropyBits ? ` · ${f.entropyBits} bits` : ''}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ds-text-muted)]">
                    Inferred OpenAPI 3.1 Payload Schema
                  </div>
                  <pre className="max-h-40 overflow-auto rounded-xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-3 font-mono text-[11px] text-emerald-300">
                    {JSON.stringify(liveReport.inferredSchema, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ATLASSIAN DESIGN ANATOMY CALLOUT SECTION */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="mb-8 max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ds-brand-bright)]">
            System Anatomy
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-[var(--ds-text)] sm:text-3xl">
            Click any module pill to inspect the runtime data plane.
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="ds-card rounded-3xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['sensor', '</> Runtime Sensor', 'bg-sky-500/15 text-sky-400 border-sky-500/35'],
                  [
                    'buffer',
                    '◎ Lock-Free Ring Buffer',
                    'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
                  ],
                  [
                    'inspector',
                    '🛡 Entropy & PII Engine',
                    'bg-amber-500/15 text-amber-400 border-amber-500/35',
                  ],
                  [
                    'contract',
                    '⌘ OpenAPI 3.1 Synthesizer',
                    'bg-purple-500/15 text-purple-400 border-purple-500/35',
                  ],
                ] as const
              ).map(([key, label, cls]) => (
                <button
                  key={key}
                  onClick={() => setActiveAnatomyTag(key)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${cls} ${
                    activeAnatomyTag === key ? 'ring-2 ring-white/40' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Interactive SVG Architecture Flow */}
            <div className="mt-6 rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-5">
              <div className="grid gap-3 sm:grid-cols-4">
                <button
                  onClick={() => setActiveAnatomyTag('sensor')}
                  className={`rounded-xl border p-3 text-left transition ${
                    activeAnatomyTag === 'sensor'
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="font-mono text-[10px] text-sky-300">STEP 01</div>
                  <div className="mt-1 text-xs font-bold text-white">Runtime Sensor</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    ByteBuddy / ASGI
                  </div>
                </button>

                <button
                  onClick={() => setActiveAnatomyTag('buffer')}
                  className={`rounded-xl border p-3 text-left transition ${
                    activeAnatomyTag === 'buffer'
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="font-mono text-[10px] text-emerald-300">STEP 02</div>
                  <div className="mt-1 text-xs font-bold text-white">Ring Buffer</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    16,384 CAS slots
                  </div>
                </button>

                <button
                  onClick={() => setActiveAnatomyTag('inspector')}
                  className={`rounded-xl border p-3 text-left transition ${
                    activeAnatomyTag === 'inspector'
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="font-mono text-[10px] text-amber-300">STEP 03</div>
                  <div className="mt-1 text-xs font-bold text-white">Payload Inspector</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    Regex + Luhn + Bits
                  </div>
                </button>

                <button
                  onClick={() => setActiveAnatomyTag('contract')}
                  className={`rounded-xl border p-3 text-left transition ${
                    activeAnatomyTag === 'contract'
                      ? 'border-purple-400 bg-purple-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="font-mono text-[10px] text-purple-300">STEP 04</div>
                  <div className="mt-1 text-xs font-bold text-white">Living Contract</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    OpenAPI 3.1 + Drift
                  </div>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                <span>Loopback IPC: 127.0.0.1:4319 / /tmp/argus.sock</span>
                <span className="text-emerald-400">Invariant: Zero Request Thread Blocking</span>
              </div>
            </div>
          </div>

          <div className="ds-card flex flex-col justify-between rounded-3xl p-7 lg:col-span-5">
            <div>
              <span className="rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ds-accent-cyan)]">
                {anatomyDetails.tag}
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-[var(--ds-text)]">
                {anatomyDetails.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
                {anatomyDetails.text}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('playground')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1868DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1558BC]"
              >
                Test in Live Sandbox
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onNavigate('glossary')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ds-border-bold)] px-4 py-2 text-xs font-semibold text-[var(--ds-text)] hover:bg-[var(--ds-surface-hover)]"
              >
                View Canonical Glossary
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* THREE-COLUMN ATLASSIAN-STYLE EDITORIAL / REPORT CARDS */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--ds-text)] sm:text-3xl">
              Engineering Notes & Verified Reports
            </h2>
            <p className="mt-1 text-sm text-[var(--ds-text-subtle)]">
              Real architecture decisions, benchmarks, and startup execution directly from the
              repository.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <button
            onClick={() => onNavigate('benchmarks')}
            className="ds-card ds-card-hover flex flex-col justify-between rounded-2xl p-6 text-left"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                <Activity className="h-3 w-3" /> V1 Freeze Report
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-[var(--ds-text)]">
                80,477 sustained requests & transparent CPU boundaries
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                Full breakdown of &lt; 0.3 ms added in-process ASGI p99 latency, 610.07s zero-loss run, and
                honest HTTP/JSON export CPU measurements.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--ds-brand-bright)]">
              Explore Benchmarks <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            onClick={() => onNavigate('architecture')}
            className="ds-card ds-card-hover flex flex-col justify-between rounded-2xl p-6 text-left"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-bold text-purple-400">
                <Layers className="h-3 w-3" /> Specs & ADR 0001
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-[var(--ds-text)]">
                14-Field Wire Contract across Java 21 & Python 3.11+
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                Inspect ByteBuddy DispatcherServlet instrumentation, ASGI lifespan cleanup, and
                fail-safe CircuitBreaker invariants.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--ds-brand-bright)]">
              Read Technical Specs <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            onClick={() => onNavigate('docs')}
            className="ds-card ds-card-hover flex flex-col justify-between rounded-2xl p-6 text-left"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-400">
                <GitBranch className="h-3 w-3" /> Masterplan & Team
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-[var(--ds-text)]">
                From Vadodara (PIEDC & SSIP 2.0) to Y Combinator
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                Quickstart commands, founding division of labor (Himanshu, Vansh, Koustav), and the
                12-month execution roadmap.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--ds-brand-bright)]">
              View Docs & Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </section>
    </div>
  )
}
