import type {
  CircuitState,
  EndpointNodeData,
  PrivacyMode,
  RingBufferSnapshot,
  RuntimeKind,
  SecurityAlert,
  TelemetryEventRecord,
  TopologyResponse,
} from '../types/argus'
import { inspectPayloadText, maskPrincipalId, sanitizeHeaders } from './scanners'
import { evaluateEndpointAgainstContract, mergeJsonSchemas, synthesizeOpenApi } from './schema'

export const DEFAULT_COMMITTED_CONTRACT: Record<string, unknown> = {
  openapi: '3.1.0',
  info: {
    title: 'Committed Service Contract (v1.0)',
    version: '1.0.0',
  },
  paths: {
    '/api/v1/orders/{order_id}': {
      get: {
        summary: 'Fetch order details',
        responses: {
          '200': {
            description: 'Order record',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    orderId: { type: 'string' },
                    item: { type: 'string' },
                    price: { type: 'number' },
                    status: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/users/{user_id}': {
      post: {
        summary: 'Provision user account',
        responses: {
          '201': {
            description: 'User provisioned',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    userId: { type: 'string' },
                    status: { type: 'string' },
                    receivedFields: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
}

export interface ScenarioPreset {
  id: string
  label: string
  badge: string
  description: string
  service: string
  runtime: RuntimeKind
  method: string
  routeTemplate: string
  path: string
  status: number
  principalId: string
  roles: string[]
  toolCaller?: string
  requestHeaders: Record<string, string>
  requestPayload: string
  responsePayload: string
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'order-clean-java',
    label: 'Parameterized Route (Java 21)',
    badge: 'CLEAN',
    description: 'Spring Boot DispatcherServlet extracts /api/v1/orders/{order_id} with SecurityContext.',
    service: 'orders-java-service',
    runtime: 'java-21-bytebuddy',
    method: 'GET',
    routeTemplate: '/api/v1/orders/{order_id}',
    path: '/api/v1/orders/ord_998124',
    status: 200,
    principalId: 'usr_alice',
    roles: ['USER', 'BUYER'],
    toolCaller: 'Claude Tool Caller',
    requestHeaders: {
      'content-type': 'application/json',
      authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.synthetic.sig',
      'x-tool-caller': 'Claude Tool Caller',
    },
    requestPayload: '',
    responsePayload: JSON.stringify(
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
    id: 'shadow-stripe-leak',
    label: 'Shadow Endpoint + Stripe Leak',
    badge: 'CRITICAL',
    description: 'Uncommitted debug route returning an unmasked live Stripe secret & admin email.',
    service: 'orders-python-service',
    runtime: 'python-asgi',
    method: 'GET',
    routeTemplate: '/api/v1/internal/dump',
    path: '/api/v1/internal/dump',
    status: 200,
    principalId: '',
    roles: [],
    requestHeaders: {
      'content-type': 'application/json',
      'x-api-key': 'internal-debug-token-998',
    },
    requestPayload: '',
    responsePayload: JSON.stringify(
      {
        service: 'billing-vault',
        stripeKey: 'sk' + '_live_dummy_test_sample_token_998124',
        adminEmail: 'ops-admin@argus-local.dev',
        environment: 'production',
      },
      null,
      2,
    ),
  },
  {
    id: 'post-schema-drift',
    label: 'POST + Schema Drift (Python ASGI)',
    badge: 'DRIFT',
    description: 'FastAPI ASGI middleware catches undocumented debugTier field + AWS/PAN drift.',
    service: 'orders-python-service',
    runtime: 'python-asgi',
    method: 'POST',
    routeTemplate: '/api/v1/users/{user_id}',
    path: '/api/v1/users/usr_456',
    status: 201,
    principalId: 'svc_provisioner',
    roles: ['ADMIN'],
    toolCaller: 'OpenAI Tool Caller',
    requestHeaders: {
      'content-type': 'application/json',
      'x-tool-caller': 'OpenAI Tool Caller',
    },
    requestPayload: JSON.stringify(
      {
        name: 'Vansh',
        role: 'LEAD',
        department: 'Data & Visuals',
      },
      null,
      2,
    ),
    responsePayload: JSON.stringify(
      {
        userId: 'usr_456',
        status: 'PROVISIONED',
        receivedFields: ['name', 'role', 'department'],
        debugTier: 'enterprise-beta',
      },
      null,
      2,
    ),
  },
  {
    id: 'entropy-pii-trap',
    label: 'High-Entropy + PAN / Card PII',
    badge: 'HIGH',
    description: 'AI Tool Caller invokes checkout endpoint exposing Luhn card, PAN, and high-entropy token.',
    service: 'billing-java-service',
    runtime: 'java-21-bytebuddy',
    method: 'POST',
    routeTemplate: '/api/v1/payments/verify',
    path: '/api/v1/payments/verify',
    status: 200,
    principalId: 'usr_koustav',
    roles: ['FINANCE_OPS'],
    toolCaller: 'DeepSeek Tool Caller',
    requestHeaders: {
      'content-type': 'application/json',
      'x-tool-caller': 'DeepSeek Tool Caller',
      cookie: 'session_id=deadbeefcafebabe',
    },
    requestPayload: JSON.stringify(
      {
        invoiceId: 'inv_2026_09',
        taxPan: 'ABCDE1234F',
        cardSample: '4532-0151-1283-0366',
      },
      null,
      2,
    ),
    responsePayload: JSON.stringify(
      {
        verified: true,
        ephemeralSecret: 'Xy9Km2Qp7Zr4Wt8Vb3Nc6Df1Gh5Jk0Mn',
      },
      null,
      2,
    ),
  },
]

interface InternalEndpointState {
  service: string
  runtime: RuntimeKind
  http_method: string
  route_template: string
  request_count: number
  durations_ns: number[]
  status_codes: Set<number>
  principals: Set<string>
  roles: Set<string>
  tool_callers: Set<string>
  sample_paths: string[]
  request_schema: Record<string, unknown>
  response_schema: Record<string, unknown>
  response_schemas_by_status: Record<string, Record<string, unknown>>
  leak_count: number
}

export class ArgusClientEngine {
  private endpoints = new Map<string, InternalEndpointState>()
  public alerts: SecurityAlert[] = []
  public eventLog: TelemetryEventRecord[] = []
  public committedContract: Record<string, unknown> | null = DEFAULT_COMMITTED_CONTRACT
  public privacyMode: PrivacyMode = 'standard'
  public ringCapacity = 64
  private bufferedCount = 0
  private publishedTotal = 0
  private droppedTotal = 0
  private exportedTotal = 0
  private consecutiveFailures = 0
  public circuitState: CircuitState = 'CLOSED'

  constructor() {
    this.seedBaseline()
  }

  public reset(seed = true): void {
    this.endpoints.clear()
    this.alerts = []
    this.eventLog = []
    this.bufferedCount = 0
    this.publishedTotal = 0
    this.droppedTotal = 0
    this.exportedTotal = 0
    this.consecutiveFailures = 0
    this.circuitState = 'CLOSED'
    if (seed) {
      this.seedBaseline()
    }
  }

  public seedBaseline(): void {
    const seededIds = ['order-clean-java', 'shadow-stripe-leak', 'post-schema-drift']
    for (const id of seededIds) {
      const preset = SCENARIO_PRESETS.find((p) => p.id === id)
      if (preset) {
        this.ingestPreset(preset, { collectorOnline: true })
      }
    }
  }

  public setPrivacyMode(mode: PrivacyMode): void {
    this.privacyMode = mode
  }

  public setCommittedContract(contract: Record<string, unknown> | null): void {
    this.committedContract = contract
  }

  public getRingBufferSnapshot(): RingBufferSnapshot {
    return {
      capacity: this.ringCapacity,
      size: this.bufferedCount,
      publishedTotal: this.publishedTotal,
      droppedTotal: this.droppedTotal,
      circuitState: this.circuitState,
      consecutiveFailures: this.consecutiveFailures,
      exportedTotal: this.exportedTotal,
    }
  }

  public drainBuffer(): void {
    this.exportedTotal += this.bufferedCount
    this.bufferedCount = 0
    this.consecutiveFailures = 0
    this.circuitState = 'CLOSED'
  }

  public simulateBurst(count: number, collectorOnline: boolean): { published: number; dropped: number } {
    let published = 0
    let dropped = 0
    const cleanPreset = SCENARIO_PRESETS[0]
    for (let i = 0; i < count; i++) {
      const res = this.ingestTransaction(
        {
          service: cleanPreset.service,
          runtime: cleanPreset.runtime,
          method: cleanPreset.method,
          routeTemplate: cleanPreset.routeTemplate,
          path: `/api/v1/orders/ord_${100000 + i}`,
          status: 200,
          principalId: `usr_burst_${i % 5}`,
          roles: ['USER'],
          toolCaller: i % 3 === 0 ? 'Claude Tool Caller' : undefined,
          requestHeaders: cleanPreset.requestHeaders,
          requestPayload: '',
          responsePayload: cleanPreset.responsePayload,
        },
        { collectorOnline, skipDetailedLog: i > 0 && count > 10 },
      )
      if (res.accepted) published++
      else dropped++
    }
    return { published, dropped }
  }

  public ingestPreset(
    preset: ScenarioPreset,
    opts: { collectorOnline?: boolean } = {},
  ): { accepted: boolean; findingsCount: number } {
    return this.ingestTransaction(
      {
        service: preset.service,
        runtime: preset.runtime,
        method: preset.method,
        routeTemplate: preset.routeTemplate,
        path: preset.path,
        status: preset.status,
        principalId: preset.principalId,
        roles: preset.roles,
        toolCaller: preset.toolCaller,
        requestHeaders: preset.requestHeaders,
        requestPayload: preset.requestPayload,
        responsePayload: preset.responsePayload,
      },
      opts,
    )
  }

  public ingestTransaction(
    input: {
      service: string
      runtime: RuntimeKind
      method: string
      routeTemplate: string
      path: string
      status: number
      principalId: string
      roles: string[]
      toolCaller?: string
      requestHeaders: Record<string, string>
      requestPayload: string
      responsePayload: string
    },
    opts: { collectorOnline?: boolean; skipDetailedLog?: boolean } = {},
  ): { accepted: boolean; findingsCount: number } {
    const collectorOnline = opts.collectorOnline ?? true

    // Simulated Lock-Free Ring Buffer CAS offer()
    if (this.bufferedCount >= this.ringCapacity) {
      this.droppedTotal += 1
      return { accepted: false, findingsCount: 0 }
    }

    this.publishedTotal += 1
    this.bufferedCount += 1

    const isMinimal = this.privacyMode === 'minimal'
    const sanitizedReqHeaders = sanitizeHeaders(input.requestHeaders, this.privacyMode)
    const reqPayload = isMinimal ? '' : input.requestPayload.slice(0, 65_536)
    const respPayload = isMinimal ? '' : input.responsePayload.slice(0, 65_536)
    const maskedPrincipal =
      isMinimal && input.principalId ? maskPrincipalId(input.principalId) : input.principalId

    const durationNanos = Math.round((0.09 + Math.random() * 0.17) * 1_000_000)

    const event: TelemetryEventRecord = {
      event_id: crypto.randomUUID ? crypto.randomUUID() : `evt_${Date.now()}_${Math.random()}`,
      timestamp_epoch_ms: Date.now(),
      duration_nanos: durationNanos,
      http_method: input.method.toUpperCase(),
      route_template: input.routeTemplate || input.path,
      path: input.path || input.routeTemplate,
      response_status: input.status,
      principal_id: maskedPrincipal,
      roles: input.roles,
      request_headers: sanitizedReqHeaders,
      response_headers: { 'content-type': 'application/json' },
      request_payload: reqPayload,
      response_payload: respPayload,
      payload_truncated:
        input.requestPayload.length > 65_536 || input.responsePayload.length > 65_536,
      service: input.service,
      runtime: input.runtime,
      tool_caller: input.toolCaller,
    }

    if (!opts.skipDetailedLog) {
      this.eventLog = [event, ...this.eventLog].slice(0, 40)
    }

    // Export step / Circuit Breaker simulation
    if (!collectorOnline) {
      this.consecutiveFailures += 1
      if (this.consecutiveFailures >= 5) {
        this.circuitState = 'OPEN'
      }
      return { accepted: true, findingsCount: 0 }
    }

    if (this.circuitState === 'OPEN') {
      this.circuitState = 'HALF_OPEN'
    }

    // Drain to Collector analysis
    this.exportedTotal += this.bufferedCount
    this.bufferedCount = 0
    this.consecutiveFailures = 0
    this.circuitState = 'CLOSED'

    const key = `${event.service}:${event.http_method} ${event.route_template}`
    let ep = this.endpoints.get(key)
    if (!ep) {
      ep = {
        service: event.service,
        runtime: event.runtime,
        http_method: event.http_method,
        route_template: event.route_template,
        request_count: 0,
        durations_ns: [],
        status_codes: new Set(),
        principals: new Set(),
        roles: new Set(),
        tool_callers: new Set(),
        sample_paths: [],
        request_schema: {},
        response_schema: {},
        response_schemas_by_status: {},
        leak_count: 0,
      }
      this.endpoints.set(key, ep)
    }

    ep.request_count += 1
    ep.durations_ns.push(event.duration_nanos)
    if (ep.durations_ns.length > 200) ep.durations_ns.shift()
    ep.status_codes.add(event.response_status)
    if (event.principal_id) ep.principals.add(event.principal_id)
    for (const r of event.roles) ep.roles.add(r)
    if (event.tool_caller) ep.tool_callers.add(event.tool_caller)
    if (!ep.sample_paths.includes(event.path) && ep.sample_paths.length < 5) {
      ep.sample_paths.push(event.path)
    }

    const reqReport = inspectPayloadText(event.request_payload)
    const respReport = inspectPayloadText(event.response_payload)

    if (Object.keys(reqReport.inferredSchema).length > 0) {
      ep.request_schema = mergeJsonSchemas(ep.request_schema, reqReport.inferredSchema)
    }
    if (Object.keys(respReport.inferredSchema).length > 0) {
      ep.response_schema = mergeJsonSchemas(ep.response_schema, respReport.inferredSchema)
      const stKey = String(event.response_status)
      ep.response_schemas_by_status[stKey] = mergeJsonSchemas(
        ep.response_schemas_by_status[stKey] ?? {},
        respReport.inferredSchema,
      )
    }

    let addedFindings = 0
    for (const [source, report] of [
      ['request', reqReport],
      ['response', respReport],
    ] as const) {
      for (const finding of report.findings) {
        ep.leak_count += 1
        addedFindings += 1
        this.alerts.unshift({
          id: `${event.event_id.slice(0, 8)}-${this.alerts.length}-${addedFindings}`,
          timestamp_epoch_ms: event.timestamp_epoch_ms,
          service: event.service,
          endpoint: `${event.http_method} ${event.route_template}`,
          category: finding.category,
          severity: finding.severity,
          description: `${finding.description} (${source})`,
          matched_sample: finding.matchedSample,
        })
      }
    }
    this.alerts = this.alerts.slice(0, 120)

    return { accepted: true, findingsCount: addedFindings }
  }

  public getTopology(): TopologyResponse {
    const servicesMap = new Map<string, { id: string; runtime: RuntimeKind; request_count: number }>()
    const toolCallersSet = new Set<string>()
    const endpointsOut: EndpointNodeData[] = []
    const allDurations: number[] = []

    for (const [id, ep] of this.endpoints.entries()) {
      const existingSvc = servicesMap.get(ep.service)
      if (existingSvc) {
        existingSvc.request_count += ep.request_count
      } else {
        servicesMap.set(ep.service, {
          id: ep.service,
          runtime: ep.runtime,
          request_count: ep.request_count,
        })
      }
      for (const tc of ep.tool_callers) toolCallersSet.add(tc)
      const sorted = [...ep.durations_ns].sort((a, b) => a - b)
      allDurations.push(...sorted)
      const p50 = sorted[Math.floor(sorted.length / 2)] ?? 0
      const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] ?? 0

      const draftNode: EndpointNodeData = {
        id,
        service: ep.service,
        runtime: ep.runtime,
        http_method: ep.http_method,
        route_template: ep.route_template,
        endpoint: `${ep.http_method} ${ep.route_template}`,
        request_count: ep.request_count,
        p50_ms: Number((p50 / 1_000_000).toFixed(2)),
        p99_ms: Number((p99 / 1_000_000).toFixed(2)),
        status_codes: Array.from(ep.status_codes).sort((a, b) => a - b),
        principals: Array.from(ep.principals).sort(),
        roles: Array.from(ep.roles).sort(),
        tool_callers: Array.from(ep.tool_callers).sort(),
        sample_paths: ep.sample_paths,
        request_schema: ep.request_schema,
        response_schema: ep.response_schema,
        response_schemas_by_status: ep.response_schemas_by_status,
        leak_count: ep.leak_count,
        is_shadow: false,
        has_drift: false,
        drift_reasons: [],
      }

      const evalResult = evaluateEndpointAgainstContract(draftNode, this.committedContract)
      draftNode.is_shadow = evalResult.isShadow
      draftNode.has_drift = evalResult.hasDrift
      draftNode.drift_reasons = evalResult.driftReasons
      endpointsOut.push(draftNode)
    }

    const sortedAll = allDurations.sort((a, b) => a - b)
    const globalP99 =
      sortedAll.length > 0
        ? Number((sortedAll[Math.min(sortedAll.length - 1, Math.floor(sortedAll.length * 0.99))] / 1_000_000).toFixed(2))
        : 0.22

    return {
      kpis: {
        active_endpoints: endpointsOut.length,
        shadow_endpoints: endpointsOut.filter((e) => e.is_shadow).length,
        drift_endpoints: endpointsOut.filter((e) => e.has_drift).length,
        active_leaks: this.alerts.length,
        dropped_events_total: this.droppedTotal,
        p99_ms: globalP99,
      },
      services: Array.from(servicesMap.values()),
      tool_callers: Array.from(toolCallersSet).sort(),
      endpoints: endpointsOut,
    }
  }

  public getOpenApiSpec(): Record<string, unknown> {
    return synthesizeOpenApi(this.getTopology().endpoints)
  }
}
