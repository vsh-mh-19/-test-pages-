import type { Edge, Node } from '@xyflow/react'
import type { EndpointNodeData, TopologyResponse } from '../types/argus'

export function buildTopologyGraph(
  topology: TopologyResponse,
  filter: 'all' | 'leaks' | 'shadow',
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = []
  const edges: Edge[] = []

  const filteredEndpoints = topology.endpoints.filter((ep) => {
    if (filter === 'leaks') return ep.leak_count > 0
    if (filter === 'shadow') return ep.is_shadow || ep.has_drift
    return true
  })

  topology.tool_callers.forEach((caller, idx) => {
    nodes.push({
      id: `caller:${caller}`,
      type: 'toolCaller',
      position: { x: 20, y: 50 + idx * 125 },
      data: { label: caller },
    })
  })

  topology.services.forEach((svc, idx) => {
    nodes.push({
      id: `svc:${svc.id}`,
      type: 'service',
      position: { x: 310, y: 60 + idx * 145 },
      data: { label: svc.id, runtime: svc.runtime, requestCount: svc.request_count },
    })
  })

  filteredEndpoints.forEach((ep: EndpointNodeData, idx) => {
    const epNodeId = `ep:${ep.id}`
    nodes.push({
      id: epNodeId,
      type: 'endpoint',
      position: { x: 640, y: 20 + idx * 130 },
      data: { endpoint: ep },
    })

    const hasLeak = ep.leak_count > 0
    const isWarn = ep.is_shadow || ep.has_drift

    edges.push({
      id: `edge:svc->${ep.id}`,
      source: `svc:${ep.service}`,
      target: epNodeId,
      animated: true,
      style: {
        stroke: hasLeak ? '#ff5630' : isWarn ? '#ffab00' : '#36b37e',
        strokeWidth: hasLeak ? 2.5 : 1.8,
      },
    })

    ep.tool_callers.forEach((caller) => {
      const edgeId = `edge:${caller}->${ep.service}`
      if (!edges.some((e) => e.id === edgeId)) {
        edges.push({
          id: edgeId,
          source: `caller:${caller}`,
          target: `svc:${ep.service}`,
          animated: true,
          style: { stroke: '#964ac0', strokeWidth: 2 },
        })
      }
    })
  })

  return { nodes, edges }
}
