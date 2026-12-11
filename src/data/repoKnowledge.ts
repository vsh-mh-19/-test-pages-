export interface GlossaryEntry {
  term: string
  category: 'Topology & Routing' | 'Contracts & Drift' | 'Security & Privacy' | 'System Components'
  definition: string
  avoid: string
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Endpoint',
    category: 'Topology & Routing',
    definition: 'The combination of an HTTP method and a parameterized Route Template (e.g., GET /api/v1/users/{id}).',
    avoid: 'Route, API, URL, URI',
  },
  {
    term: 'Route Template',
    category: 'Topology & Routing',
    definition: 'The parameterized path pattern defined by the backend framework router (e.g., /orders/{orderId}/items).',
    avoid: 'Path, URI pattern, route',
  },
  {
    term: 'Path',
    category: 'Topology & Routing',
    definition: 'The concrete, literal request URI observed over the wire (e.g., /orders/ord_9821/items).',
    avoid: 'URL, route',
  },
  {
    term: 'Shadow Endpoint',
    category: 'Topology & Routing',
    definition: 'An Endpoint actively serving runtime traffic that has no corresponding declaration in the committed Contract.',
    avoid: 'Undocumented API, zombie endpoint, rogue route',
  },
  {
    term: 'Contract',
    category: 'Contracts & Drift',
    definition: 'The authoritative OpenAPI 3.1 document defining the declared interface and schema of a service.',
    avoid: 'Spec, Swagger, API definition',
  },
  {
    term: 'Contract Drift',
    category: 'Contracts & Drift',
    definition:
      'Any measurable divergence between observed runtime traffic and the committed Contract, including undocumented fields, type mismatches, or status code changes.',
    avoid: 'Schema drift, breaking change',
  },
  {
    term: 'Payload Schema',
    category: 'Contracts & Drift',
    definition: 'The structural definition (types, required fields, nesting) inferred from request or response bodies.',
    avoid: 'JSON schema, model, body structure',
  },
  {
    term: 'Secret',
    category: 'Security & Privacy',
    definition:
      'High-entropy cryptographic material or credentials (API keys, private tokens, connection strings) observed in headers or payloads.',
    avoid: 'Token, password, key',
  },
  {
    term: 'PII',
    category: 'Security & Privacy',
    definition:
      'Personally Identifiable Information (emails, phone numbers, government IDs, payment card numbers) observed in plaintext payloads.',
    avoid: 'Sensitive data, user info, customer data',
  },
  {
    term: 'Leak',
    category: 'Security & Privacy',
    definition:
      'The appearance of an unmasked Secret or PII in an unauthorized context, such as a public response body, URL query parameter, or unencrypted external agent tool call.',
    avoid: 'Breach, exposure, spill',
  },
  {
    term: 'Runtime Sensor',
    category: 'System Components',
    definition:
      'The in-process instrumentation agent (Java Agent or Python ASGI middleware) embedded within the target service runtime.',
    avoid: 'Agent (ambiguous with AI Agent), SDK, interceptor',
  },
  {
    term: 'Collector',
    category: 'System Components',
    definition:
      'The local or in-network daemon that ingests Telemetry Events from Runtime Sensors to infer schemas and evaluate security rules.',
    avoid: 'Server, backend, daemon',
  },
  {
    term: 'Telemetry Event',
    category: 'System Components',
    definition:
      'The standardized, structured 14-field record emitted by a Runtime Sensor containing Endpoint metadata, sanitized schemas, and timing.',
    avoid: 'Log, trace, span, packet',
  },
  {
    term: 'Tool Caller',
    category: 'System Components',
    definition:
      'An external automated client (specifically an autonomous AI Agent such as Claude or GPT) invoking an Endpoint via function or tool calling.',
    avoid: 'Agent, AI, client, user',
  },
]

export interface BenchmarkRow {
  label: string
  category: 'in-process' | 'uvicorn-light' | 'uvicorn-cpu' | 'micro'
  p50Ms: number
  p99Ms: number
  rps: number
  cpuMsPerReq?: number
  notes: string
  status?: 'MET' | 'BASELINE' | 'LIMITATION' | 'INCONCLUSIVE'
}

export const IN_PROCESS_BENCHMARKS: BenchmarkRow[] = [
  {
    label: 'Baseline FastAPI (Uninstrumented)',
    category: 'in-process',
    p50Ms: 1.0532,
    p99Ms: 2.0615,
    rps: 884.5,
    notes: '1,000 sequential requests via httpx.ASGITransport',
    status: 'BASELINE',
  },
  {
    label: 'Standard Sensor (PrivacyPolicy.standard)',
    category: 'in-process',
    p50Ms: 1.1651,
    p99Ms: 1.9759,
    rps: 809.4,
    notes: '+0.1119 ms p50; -0.0856 ms p99 (well below <0.3 ms target); 44.95 µs raw ASGI call',
    status: 'MET',
  },
  {
    label: 'Minimal Sensor (PrivacyPolicy.minimal)',
    category: 'in-process',
    p50Ms: 1.1370,
    p99Ms: 1.8387,
    rps: 845.8,
    notes: '+0.0838 ms p50; -0.2228 ms p99; 37.94 µs raw ASGI call; metadata-only',
    status: 'MET',
  },
  {
    label: 'Collector Offline (MockTransport Bypass)',
    category: 'in-process',
    p50Ms: 1.1200,
    p99Ms: 1.6863,
    rps: 866.3,
    notes: 'CircuitBreaker opens cleanly (OPEN); 250 events retained without blocking app',
    status: 'MET',
  },
]

export const UVICORN_LIGHTWEIGHT_BENCHMARKS: BenchmarkRow[] = [
  {
    label: 'Uvicorn Baseline (Uninstrumented)',
    category: 'uvicorn-light',
    p50Ms: 132.626,
    p99Ms: 695.223,
    rps: 108.6,
    cpuMsPerReq: 0.9375,
    notes: '5 × 500 requests (c=20) over loopback TCP',
    status: 'BASELINE',
  },
  {
    label: 'Standard Sensor (100 ms flush)',
    category: 'uvicorn-light',
    p50Ms: 137.900,
    p99Ms: 610.942,
    rps: 107.7,
    cpuMsPerReq: 1.7188,
    notes: '100.0% export delivery (2,711/2,711 across 241 batches); +83.3% CPU from async HTTP/JSON POSTs',
    status: 'LIMITATION',
  },
  {
    label: 'Minimal Sensor (100 ms flush)',
    category: 'uvicorn-light',
    p50Ms: 134.646,
    p99Ms: 656.579,
    rps: 108.7,
    cpuMsPerReq: 1.5625,
    notes: '100.0% export delivery (233 batches); +66.7% CPU on trivial sub-millisecond handlers',
    status: 'LIMITATION',
  },
  {
    label: 'Export Disabled (Buffer Only)',
    category: 'uvicorn-light',
    p50Ms: 120.685,
    p99Ms: 609.371,
    rps: 121.7,
    cpuMsPerReq: 0.8125,
    notes: '2,711 queued cleanly; confirms ~45 µs request path vs HTTP/JSON export CPU cost',
    status: 'MET',
  },
]

export const MICROBENCHMARKS = [
  {
    name: 'TelemetryBuffer Saturation (50k offers, cap=16,384)',
    metric: '229,533.4 ops/s',
    detail: '16,384 published, 33,616 dropped non-blocking, peak 1,000.59 KiB',
  },
  {
    name: 'TelemetryBuffer Single-Thread Drain (10k events)',
    metric: '5,517,850.2 ops/s',
    detail: 'FIFO batch drain without GC pressure ([0, 0, 0] Gen0/1/2 triggers)',
  },
  {
    name: '4-Producer Contention + Consumer',
    metric: '305,617.9 ops/s',
    detail: '7,207 published == 7,207 consumed, retained 18.61 KiB after clear()',
  },
  {
    name: 'SchemaAccumulator.observe() Throughput',
    metric: '43,803.0 ops/s',
    detail: '22.5 µs mean per observation (2.14x faster after fast-path commutative merge)',
  },
  {
    name: 'PayloadInspector Clean JSON (22 B–80 B)',
    metric: '25,160.5 scans/s',
    detail: '39.4 µs mean latency, 2.77 KiB peak traced memory',
  },
  {
    name: 'PayloadInspector Leaky 1 KB JSON',
    metric: '5,580.0 scans/s',
    detail: '178.9 µs mean latency catching Stripe + Email + PAN + Luhn card',
  },
]

export const SUSTAINED_STABILITY = {
  durationSeconds: 610.07,
  cooldownSeconds: 15.0,
  workloadRequests: 80_477,
  totalObserved: 80_603,
  failures: 0,
  meanThroughputRps: 131.91,
  p50Ms: 32.615,
  p99Ms: 153.681,
  p99LoopLagMs: 9.635,
  appStartRssMib: 57.99,
  appPeakRssMib: 61.4,
  appEndRssMib: 59.64,
  collectorStartRssMib: 55.36,
  collectorEndRssMib: 55.98,
  accountingDelta: 0,
  testSuiteCount: '82 / 82 Python tests passing (freeze report); Java 21 + Spring Boot 3 ByteBuddy suite verified',
}

export const TEAM_MEMBERS = [
  {
    name: 'Himanshu Jha',
    handle: '@HimanshuJha-2005',
    role: 'Co-Founder & CTO · Systems Architecture',
    ownership: [
      'argus-agent (Java 21 ByteBuddy)',
      'argus-core (Lock-Free Ring Buffer & Inspector)',
      'Collector Concurrency & Security Rules',
    ],
    deliverable:
      'Working -javaagent capturing Spring Boot 3 traffic via DispatcherServlet.doDispatch with < 0.3 ms overhead and shaded namespaces.',
    accent: 'sky',
  },
  {
    name: 'Vansh',
    handle: 'Product & Data',
    role: 'Co-Founder & Head of Product / Data',
    ownership: [
      'argus-python (ASGI 3.0 Middleware Sensor)',
      'PII / Secret / Shannon Entropy Engine',
      'argus-ui (React & Interactive Topology Graph)',
    ],
    deliverable:
      'FastAPI / Starlette ASGI middleware + deterministic OpenAPI 3.1 schema inference + interactive local dashboard.',
    accent: 'emerald',
  },
  {
    name: 'Koustav',
    handle: 'Growth & DevRel',
    role: 'Co-Founder & Head of Growth',
    ownership: [
      'Developer Docs & Quickstarts',
      'SSIP 2.0 & PIEDC Pitch Decks',
      'User Interviews & Cold Outreach',
    ],
    deliverable:
      '25 recorded developer user interviews + Parul University / Gujarat SSIP 2.0 grant materials.',
    accent: 'purple',
  },
]

export const ROADMAP_QUARTERS = [
  {
    quarter: 'Q1 · Months 1–3',
    title: 'Core Engine Alpha',
    items: [
      'Java 21 ByteBuddy agent intercepting Spring Boot DispatcherServlet',
      'Python ASGI 3.0 middleware sensor for FastAPI & Starlette',
      'Lock-free ring buffer (16,384 slots) & deterministic secret/PII scanners',
      'PIEDC / Vadodara Startup Fest & Gujarat SSIP 2.0 grant pitch (₹2.5L–₹5L equity-free)',
    ],
  },
  {
    quarter: 'Q2 · Months 4–6',
    title: 'Open-Source Public Launch',
    items: [
      'Apache-2.0 open-source release with world-class docs & quickstarts',
      'Interactive API topology map + one-click OpenAPI 3.1 export',
      'Show HN, Reddit (/r/java, /r/Python, /r/devops) & Product Hunt launch',
      'Target: 500+ GitHub Stars, 20+ active engineering teams',
    ],
  },
  {
    quarter: 'Q3 · Months 7–9',
    title: 'CI/CD Gating & Design Partners',
    items: [
      'GitHub Action PR gate failing on PII leaks or breaking Contract Drift',
      'Runtime BOLA / IDOR heuristics correlating principal IDs & object IDs',
      'i-Hub Gujarat / NIDHI-PRAYAS support & Google for Startups Cloud credits',
      'Close 3–5 friendly SaaS design partners in staging environments',
    ],
  },
  {
    quarter: 'Q4 · Months 10–12',
    title: 'YC Application & Commercial Pilots',
    items: [
      'Hosted Team Dashboard (Open-Core commercial compliance tier)',
      '2-minute setup demo showing sub-millisecond critical leak detection',
      'Secure 2+ paid pilot contracts / enterprise LOIs ($500–$2,000/mo)',
      'Y Combinator (YC) / Peak XV Surge / Antler India submission',
    ],
  },
]

export const JAVA_QUICKSTART_SNIPPET = `# 1. Build shaded ByteBuddy Runtime Sensor + Spring Boot sample
git clone https://github.com/HimanshuJha-2005/argus.git
cd argus
mvn clean package -DskipTests

# 2. Attach in-process Java 21 Runtime Sensor (zero code changes)
java -javaagent:argus-agent/target/argus-agent-0.1.0-SNAPSHOT.jar \\
     -jar argus-sample/target/argus-sample-0.1.0-SNAPSHOT.jar

# Output confirms bounded 16,384-slot lock-free ring buffer ready:
# [Argus] Runtime sensor initialized with capacity 16384`

export const PYTHON_QUICKSTART_SNIPPET = `from fastapi import FastAPI
from argus_python import ArgusASGIMiddleware, PrivacyPolicy, SensorConfig

app = FastAPI(title="Orders Service")

# Attach pure ASGI 3.0 Runtime Sensor (standard or metadata-only minimal mode)
app.add_middleware(
    ArgusASGIMiddleware,
    config=SensorConfig(
        service_name="orders-python-service",
        privacy=PrivacyPolicy.standard(),  # or PrivacyPolicy.minimal()
    ),
)`

export const WIRE_SCHEMA_JSON = `{
  "event_id": "11111111-1111-4111-8111-111111111111",
  "timestamp_epoch_ms": 1765380000123,
  "duration_nanos": 148200,
  "http_method": "POST",
  "route_template": "/api/v1/users/{user_id}",
  "path": "/api/v1/users/usr_456",
  "response_status": 201,
  "principal_id": "p:a9f3c210e48b",
  "roles": ["ADMIN"],
  "request_headers": { "content-type": "application/json", "authorization": "[REDACTED]" },
  "response_headers": { "content-type": "application/json" },
  "request_payload": "eyJuYW1lIjoiVmluYXkiLCJyb2xlIjoiTEVBRCJ9",
  "response_payload": "eyJ1c2VySWQiOiJ1c3JfNDU2Iiwic3RhdHVzIjoiUFJPVklTSU9ORUQifQ==",
  "payload_truncated": false
}`
