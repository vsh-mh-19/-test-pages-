export type FindingCategory = 'SECRET_LEAK' | 'PII_LEAK'
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type PrivacyMode = 'standard' | 'minimal'
export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'
export type RuntimeKind = 'java-21-bytebuddy' | 'python-asgi'

export interface SecurityFinding {
  category: FindingCategory
  description: string
  matchedSample: string
  severity: Severity
  entropyBits?: number
}

export interface InspectionReport {
  hasLeaks: boolean
  findings: SecurityFinding[]
  inferredSchema: Record<string, unknown>
  inspectionTruncated: boolean
  scanTimeMicros: number
}

export interface TelemetryEventRecord {
  event_id: string
  timestamp_epoch_ms: number
  duration_nanos: number
  http_method: string
  route_template: string
  path: string
  response_status: number
  principal_id: string
  roles: string[]
  request_headers: Record<string, string>
  response_headers: Record<string, string>
  request_payload: string
  response_payload: string
  payload_truncated: boolean
  service: string
  runtime: RuntimeKind
  tool_caller?: string
}

export interface SecurityAlert {
  id: string
  timestamp_epoch_ms: number
  service: string
  endpoint: string
  category: FindingCategory
  severity: Severity
  description: string
  matched_sample: string
}

export interface EndpointNodeData {
  id: string
  service: string
  runtime: RuntimeKind
  http_method: string
  route_template: string
  endpoint: string
  request_count: number
  p50_ms: number
  p99_ms: number
  status_codes: number[]
  principals: string[]
  roles: string[]
  tool_callers: string[]
  sample_paths: string[]
  request_schema: Record<string, unknown>
  response_schema: Record<string, unknown>
  response_schemas_by_status: Record<string, Record<string, unknown>>
  leak_count: number
  is_shadow: boolean
  has_drift: boolean
  drift_reasons: string[]
}

export interface TopologyKpis {
  active_endpoints: number
  shadow_endpoints: number
  drift_endpoints: number
  active_leaks: number
  dropped_events_total: number
  p99_ms: number
}

export interface TopologyResponse {
  kpis: TopologyKpis
  services: { id: string; runtime: RuntimeKind; request_count: number }[]
  tool_callers: string[]
  endpoints: EndpointNodeData[]
}

export interface RingBufferSnapshot {
  capacity: number
  size: number
  publishedTotal: number
  droppedTotal: number
  circuitState: CircuitState
  consecutiveFailures: number
  exportedTotal: number
}
