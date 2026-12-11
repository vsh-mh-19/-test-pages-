import { useMemo, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type NodeProps,
} from '@xyflow/react'
import { Bot, GitCompare, Server, ShieldAlert } from 'lucide-react'
import type { EndpointNodeData, TopologyResponse } from '../types/argus'
import { buildTopologyGraph } from '../utils/layoutGraph'

function ToolCallerNode({ data }: NodeProps) {
  return (
    <div className="min-w-[205px] rounded-xl border border-purple-500/40 bg-[var(--ds-surface-overlay)] px-4 py-3 shadow-lg">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-purple-400">
        <Bot className="h-3.5 w-3.5" />
        Tool Caller
      </div>
      <div className="mt-1 text-sm font-semibold text-[var(--ds-text)]">{String(data.label)}</div>
      <Handle type="source" position={Position.Right} className="!bg-purple-400" />
    </div>
  )
}

function ServiceNode({ data }: NodeProps) {
  return (
    <div className="min-w-[225px] rounded-xl border border-[#1868DB]/50 bg-[var(--ds-surface-overlay)] px-4 py-3 shadow-lg">
      <Handle type="target" position={Position.Left} className="!bg-sky-400" />
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ds-brand-bright)]">
          <Server className="h-3.5 w-3.5" />
          Runtime Sensor
        </span>
        <span className="rounded bg-[var(--ds-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ds-text-muted)]">
          {String(data.runtime) === 'java-21-bytebuddy' ? 'Java 21' : 'ASGI 3.0'}
        </span>
      </div>
      <div className="mt-1 text-sm font-semibold text-[var(--ds-text)]">{String(data.label)}</div>
      <div className="mt-0.5 font-mono text-xs text-[var(--ds-text-subtle)]">
        {String(data.requestCount)} captured reqs
      </div>
      <Handle type="source" position={Position.Right} className="!bg-sky-400" />
    </div>
  )
}

function EndpointNode({ data }: NodeProps) {
  const ep = data.endpoint as EndpointNodeData
  const hasLeak = ep.leak_count > 0
  const borderClass = hasLeak
    ? 'border-red-500 ring-2 ring-red-500/25'
    : ep.is_shadow || ep.has_drift
      ? 'border-amber-500/80'
      : 'border-emerald-500/50'

  return (
    <div
      className={`min-w-[285px] cursor-pointer rounded-xl border bg-[var(--ds-surface-overlay)] px-4 py-3 shadow-lg transition hover:brightness-110 ${borderClass}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-slate-400" />
      <div className="flex items-center justify-between gap-2">
        <span className="rounded bg-[var(--ds-surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--ds-brand-bright)]">
          {ep.http_method}
        </span>
        <div className="flex items-center gap-1.5">
          {ep.is_shadow && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
              SHADOW
            </span>
          )}
          {ep.has_drift && (
            <span className="flex items-center gap-0.5 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-400">
              <GitCompare className="h-3 w-3" /> DRIFT
            </span>
          )}
          {hasLeak && (
            <span className="flex items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-400">
              <ShieldAlert className="h-3 w-3" />
              {ep.leak_count} LEAK
            </span>
          )}
        </div>
      </div>
      <div className="mt-1.5 font-mono text-xs font-semibold text-[var(--ds-text)]">
        {ep.route_template}
      </div>
      <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[var(--ds-text-muted)]">
        <span>{ep.request_count} reqs</span>
        <span>p99 {ep.p99_ms} ms</span>
      </div>
    </div>
  )
}

const nodeTypes = {
  toolCaller: ToolCallerNode,
  service: ServiceNode,
  endpoint: EndpointNode,
}

interface TopologyGraphProps {
  topology: TopologyResponse
  onSelectEndpoint: (ep: EndpointNodeData) => void
}

export function TopologyGraph({ topology, onSelectEndpoint }: TopologyGraphProps) {
  const [filter, setFilter] = useState<'all' | 'leaks' | 'shadow'>('all')
  const { nodes, edges } = useMemo(
    () => buildTopologyGraph(topology, filter),
    [topology, filter],
  )

  return (
    <div className="ds-card flex h-[540px] flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border)] px-4 py-3">
        <div className="text-xs text-[var(--ds-text-subtle)]">
          Click any <strong className="text-[var(--ds-text)]">Endpoint</strong> node to open its
          Payload Schema, SecurityContext, and Leak drawer.
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              ['all', 'All Endpoints'],
              ['leaks', 'Leaks Only'],
              ['shadow', 'Shadow & Drift'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === key
                  ? 'bg-[#1868DB]/20 text-[var(--ds-brand-bright)] ring-1 ring-[#1868DB]/40'
                  : 'text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 bg-[var(--ds-surface-sunken)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          onNodeClick={(_, node) => {
            if (node.type === 'endpoint' && node.data?.endpoint) {
              onSelectEndpoint(node.data.endpoint as EndpointNodeData)
            }
          }}
        >
          <Background color="var(--ds-border)" gap={22} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              if (n.type === 'endpoint') {
                const ep = n.data?.endpoint as EndpointNodeData | undefined
                if (ep && ep.leak_count > 0) return '#ff5630'
                if (ep?.is_shadow || ep?.has_drift) return '#ffab00'
                return '#36b37e'
              }
              if (n.type === 'toolCaller') return '#964ac0'
              return '#1868db'
            }}
            maskColor="rgba(8, 10, 15, 0.72)"
            style={{ backgroundColor: 'var(--ds-surface-overlay)' }}
          />
        </ReactFlow>
      </div>
    </div>
  )
}
