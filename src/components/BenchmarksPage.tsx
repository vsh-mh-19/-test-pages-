import { useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, Cpu, Gauge, Server } from 'lucide-react'
import {
  IN_PROCESS_BENCHMARKS,
  MICROBENCHMARKS,
  SUSTAINED_STABILITY,
  UVICORN_LIGHTWEIGHT_BENCHMARKS,
} from '../data/repoKnowledge'

export function BenchmarksPage() {
  const [suite, setSuite] = useState<'in-process' | 'uvicorn-light'>('in-process')
  const rows =
    suite === 'in-process' ? IN_PROCESS_BENCHMARKS : UVICORN_LIGHTWEIGHT_BENCHMARKS

  const maxP99 = Math.max(...rows.map((r) => r.p99Ms), 1)

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
            <Gauge className="h-3.5 w-3.5" /> PYTHON_V1_FREEZE_REPORT.md · Verified Local Runs
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[var(--ds-text)] sm:text-4xl">
            Measured Performance &amp; Stability Benchmarks
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
            Every figure below is taken verbatim from reproducible local synthetic benchmark runs on
            Windows 11 / Python 3.13.1 (12 logical CPUs) — including honest architectural
            limitations.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-raised)] p-1">
          <button
            onClick={() => setSuite('in-process')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              suite === 'in-process'
                ? 'bg-[#1868DB] text-white'
                : 'text-[var(--ds-text-subtle)] hover:text-[var(--ds-text)]'
            }`}
          >
            In-Process ASGI
          </button>
          <button
            onClick={() => setSuite('uvicorn-light')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              suite === 'uvicorn-light'
                ? 'bg-[#1868DB] text-white'
                : 'text-[var(--ds-text-subtle)] hover:text-[var(--ds-text)]'
            }`}
          >
            Multi-Process Uvicorn TCP
          </button>
        </div>
      </div>

      {/* Interactive Bar Chart Comparison */}
      <section className="ds-card rounded-3xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ds-text)]">
              {suite === 'in-process'
                ? 'In-Process ASGI Transport (1,000 Sequential Requests)'
                : 'Multi-Process Uvicorn Loopback TCP (5 × 500 Requests, c=20)'}
            </h2>
            <p className="text-xs text-[var(--ds-text-subtle)]">
              Comparing p50, p99 latency, and sustained requests per second across sensor modes.
            </p>
          </div>
          <span className="rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-1 font-mono text-xs text-[var(--ds-text-muted)]">
            Lower latency bar = faster
          </span>
        </div>

        <div className="space-y-4">
          {rows.map((row) => {
            const p99Width = Math.max(8, Math.round((row.p99Ms / maxP99) * 100))
            const p50Width = Math.max(4, Math.round((row.p50Ms / maxP99) * 100))
            return (
              <div
                key={row.label}
                className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--ds-text)]">{row.label}</span>
                    {row.status && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          row.status === 'MET'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : row.status === 'LIMITATION'
                              ? 'bg-amber-500/20 text-amber-400'
                              : 'bg-slate-500/20 text-slate-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 font-mono text-xs">
                    <span className="text-[var(--ds-accent-cyan)]">p50: {row.p50Ms} ms</span>
                    <span className="text-[var(--ds-text)]">p99: {row.p99Ms} ms</span>
                    <span className="text-emerald-400">{row.rps} RPS</span>
                    {row.cpuMsPerReq !== undefined && (
                      <span className="text-amber-400">{row.cpuMsPerReq} ms CPU/req</span>
                    )}
                  </div>
                </div>

                {/* Dual visual progress bar (p99 backdrop + p50 foreground) */}
                <div className="mt-3 space-y-1.5">
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--ds-surface-sunken)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1868DB] to-[#38BDF8] transition-all duration-500"
                      style={{ width: `${p99Width}%` }}
                      title={`p99: ${row.p99Ms} ms`}
                    />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ds-surface-sunken)]">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                      style={{ width: `${p50Width}%` }}
                      title={`p50: ${row.p50Ms} ms`}
                    />
                  </div>
                </div>

                <p className="mt-2 text-xs text-[var(--ds-text-subtle)]">{row.notes}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Sustained 10-Minute Stability Run */}
      <section className="ds-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Server className="h-4 w-4" /> Sustained Dual-Process Run (run_sustained_workload.py)
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[var(--ds-text)]">
              610.07s Continuous Load · Zero Drops · Zero Leak Growth
            </h2>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-emerald-400">
            82 / 82 Python Regression Tests Pass
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">Active Duration</div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ds-text)]">
              {SUSTAINED_STABILITY.durationSeconds}s
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">Workload Requests</div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ds-text)]">
              {SUSTAINED_STABILITY.workloadRequests.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">Request Failures</div>
            <div className="mt-1 font-mono text-xl font-bold text-emerald-400">
              {SUSTAINED_STABILITY.failures}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">Accounting Delta</div>
            <div className="mt-1 font-mono text-xl font-bold text-emerald-400">
              {SUSTAINED_STABILITY.accountingDelta}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">App RSS Trajectory</div>
            <div className="mt-1 font-mono text-base font-bold text-[var(--ds-accent-cyan)]">
              {SUSTAINED_STABILITY.appStartRssMib} → {SUSTAINED_STABILITY.appEndRssMib} MiB
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-4">
            <div className="text-[11px] text-[var(--ds-text-muted)]">p99 Event Loop Lag</div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ds-text)]">
              {SUSTAINED_STABILITY.p99LoopLagMs} ms
            </div>
          </div>
        </div>
      </section>

      {/* Component Microbenchmarks Grid */}
      <section>
        <div className="mb-5 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-[var(--ds-brand-bright)]" />
          <h2 className="font-display text-2xl font-bold text-[var(--ds-text)]">
            Subsystem Microbenchmarks
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MICROBENCHMARKS.map((item) => (
            <div key={item.name} className="ds-card ds-card-hover rounded-2xl p-5">
              <div className="font-mono text-2xl font-extrabold text-[var(--ds-brand-bright)]">
                {item.metric}
              </div>
              <h3 className="mt-2 text-sm font-bold text-[var(--ds-text)]">{item.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ds-text-subtle)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Honest Target Evaluation Table */}
      <section className="ds-card overflow-hidden rounded-3xl">
        <div className="border-b border-[var(--ds-border)] px-6 py-4">
          <h2 className="font-display text-lg font-bold text-[var(--ds-text)]">
            Honest Target Evaluation (Python V1 Freeze Report)
          </h2>
        </div>
        <div className="divide-y divide-[var(--ds-border)] text-sm">
          <div className="grid gap-2 px-6 py-4 md:grid-cols-12 md:items-center">
            <div className="font-semibold text-[var(--ds-text)] md:col-span-3">
              &lt; 0.3 ms added p99 (In-Process ASGI)
            </div>
            <div className="md:col-span-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> MET
              </span>
            </div>
            <div className="text-xs text-[var(--ds-text-subtle)] md:col-span-7">
              Standard +0.1119 ms p50 (-0.0856 ms p99); Minimal +0.0838 ms p50; raw ASGI call
              overhead 44.95 µs standard / 37.94 µs minimal.
            </div>
          </div>

          <div className="grid gap-2 px-6 py-4 md:grid-cols-12 md:items-center">
            <div className="font-semibold text-[var(--ds-text)] md:col-span-3">
              &lt; 0.3 ms added p99 (Loopback TCP c=20)
            </div>
            <div className="md:col-span-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-300">
                <Activity className="h-3.5 w-3.5" /> INCONCLUSIVE
              </span>
            </div>
            <div className="text-xs text-[var(--ds-text-subtle)] md:col-span-7">
              Baseline Windows TCP loopback p99 jitter (49–461 ms stdev) masks the ~45 µs
              request-path sensor cost.
            </div>
          </div>

          <div className="grid gap-2 px-6 py-4 md:grid-cols-12 md:items-center">
            <div className="font-semibold text-[var(--ds-text)] md:col-span-3">
              &lt; 1% CPU overhead (Lightweight JSON)
            </div>
            <div className="md:col-span-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" /> NOT MET
              </span>
            </div>
            <div className="text-xs text-[var(--ds-text-subtle)] md:col-span-7">
              +83.3% standard / +66.7% minimal on trivial 0.94 ms/req handlers because async httpx
              HTTP/1.1 + JSON/base64 export takes ~0.6–0.8 ms CPU/req on the shared event loop.
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
