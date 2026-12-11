import { useEffect } from 'react'
import { GitCompare, ShieldAlert, X } from 'lucide-react'
import type { EndpointNodeData, SecurityAlert } from '../types/argus'

interface EndpointDrawerProps {
  endpoint: EndpointNodeData | null
  alerts: SecurityAlert[]
  onClose: () => void
}

export function EndpointDrawer({ endpoint, alerts, onClose }: EndpointDrawerProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  if (!endpoint) return null

  const matchingAlerts = alerts.filter((a) => a.endpoint === endpoint.endpoint)

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--ds-border)] bg-[var(--ds-surface-overlay)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[var(--ds-border)] p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#1868DB]/20 px-2 py-0.5 font-mono text-xs font-bold text-[var(--ds-brand-bright)]">
                {endpoint.http_method}
              </span>
              <span className="text-xs text-[var(--ds-text-subtle)]">{endpoint.service}</span>
              <span className="rounded border border-[var(--ds-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ds-text-muted)]">
                {endpoint.runtime}
              </span>
            </div>
            <h2 className="mt-1.5 font-mono text-base font-bold text-[var(--ds-text)]">
              {endpoint.route_template}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ds-text-muted)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]"
            aria-label="Close endpoint drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <div className="text-[11px] text-[var(--ds-text-muted)]">Requests</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-[var(--ds-text)]">
                {endpoint.request_count}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <div className="text-[11px] text-[var(--ds-text-muted)]">p50 / p99</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-[var(--ds-accent-emerald)]">
                {endpoint.p50_ms}/{endpoint.p99_ms}ms
              </div>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3">
              <div className="text-[11px] text-[var(--ds-text-muted)]">HTTP Status</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[var(--ds-text)]">
                {endpoint.status_codes.join(', ') || '—'}
              </div>
            </div>
          </div>

          {(endpoint.is_shadow || endpoint.has_drift) && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
                <GitCompare className="h-4 w-4" />
                {endpoint.is_shadow ? 'Shadow Endpoint Detected' : 'Contract Drift Detected'}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--ds-text)]">
                {endpoint.drift_reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {matchingAlerts.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-400">
                <ShieldAlert className="h-4 w-4" />
                Active Leaks ({matchingAlerts.length})
              </h3>
              <div className="space-y-2">
                {matchingAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-red-300">{alert.description}</span>
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-300">
                        {alert.severity}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[var(--ds-text-subtle)]">
                      Masked sample: {alert.matched_sample}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
              Observed Literal Paths
            </h3>
            <div className="space-y-1 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3 font-mono text-xs text-[var(--ds-text-subtle)]">
              {endpoint.sample_paths.length > 0
                ? endpoint.sample_paths.map((p) => <div key={p}>{p}</div>)
                : 'No literal paths recorded'}
            </div>
          </div>

          <div>
            <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
              Security Context (Principals & Roles)
            </h3>
            <div className="space-y-1 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3 font-mono text-xs text-[var(--ds-text-subtle)]">
              <div>Principals: {endpoint.principals.join(', ') || 'Unauthenticated / omitted'}</div>
              <div>Roles: {endpoint.roles.join(', ') || 'None'}</div>
              <div>Tool Callers: {endpoint.tool_callers.join(', ') || 'Direct client'}</div>
            </div>
          </div>

          <div>
            <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
              Inferred Response Payload Schema
            </h3>
            <pre className="overflow-x-auto rounded-xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-3 font-mono text-xs text-emerald-300">
              {JSON.stringify(endpoint.response_schema, null, 2)}
            </pre>
          </div>

          {Object.keys(endpoint.request_schema).length > 0 && (
            <div>
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
                Inferred Request Payload Schema
              </h3>
              <pre className="overflow-x-auto rounded-xl border border-[var(--ds-border)] bg-[var(--ds-code-bg)] p-3 font-mono text-xs text-sky-300">
                {JSON.stringify(endpoint.request_schema, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
