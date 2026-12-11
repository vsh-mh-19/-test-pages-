import type { EndpointNodeData } from '../types/argus'

type JsonSchema = Record<string, unknown>

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function primitiveSchema(val: unknown): JsonSchema {
  if (typeof val === 'boolean') return { type: 'boolean' }
  if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' }
  if (val === null) return { type: 'null' }
  return { type: 'string' }
}

function cloneSchema(schema: JsonSchema): JsonSchema {
  return JSON.parse(JSON.stringify(schema)) as JsonSchema
}

function buildSchemaFromAst(value: unknown, depth = 0, maxDepth = 16): JsonSchema {
  if (!isPlainObject(value) && !Array.isArray(value)) {
    return primitiveSchema(value)
  }
  if (depth >= maxDepth) {
    return {}
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array', items: {} }
    let mergedItems: JsonSchema = {}
    for (const item of value.slice(0, 64)) {
      const itemSchema = buildSchemaFromAst(item, depth + 1, maxDepth)
      mergedItems = mergeJsonSchemas(mergedItems, itemSchema)
    }
    return { type: 'array', items: mergedItems }
  }

  const properties: Record<string, JsonSchema> = Object.create(null)
  const keys = Object.keys(value).sort()
  for (const key of keys) {
    properties[key] = buildSchemaFromAst(value[key], depth + 1, maxDepth)
  }
  const out: JsonSchema = { type: 'object', properties }
  if (keys.length > 0) out.required = keys
  return out
}

export function inferJsonSchema(payloadText: string): JsonSchema {
  const trimmed = payloadText.trim()
  if (!trimmed) return {}
  try {
    const parsed: unknown = JSON.parse(trimmed)
    return buildSchemaFromAst(parsed)
  } catch {
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return {}
    }
    return { type: 'string' }
  }
}

function flattenVariants(schema: JsonSchema): JsonSchema[] {
  if (Array.isArray(schema.anyOf)) {
    return (schema.anyOf as JsonSchema[]).flatMap((item) =>
      isPlainObject(item) ? flattenVariants(item) : [],
    )
  }
  return [cloneSchema(schema)]
}

export function mergeJsonSchemas(a: JsonSchema, b: JsonSchema): JsonSchema {
  if (!a || Object.keys(a).length === 0) return cloneSchema(b || {})
  if (!b || Object.keys(b).length === 0) return cloneSchema(a || {})
  const sigA = JSON.stringify(a)
  const sigB = JSON.stringify(b)
  if (sigA === sigB) return cloneSchema(a)

  if (a.type === 'object' && b.type === 'object') {
    const propsA = isPlainObject(a.properties) ? (a.properties as Record<string, JsonSchema>) : {}
    const propsB = isPlainObject(b.properties) ? (b.properties as Record<string, JsonSchema>) : {}
    const allKeys = Array.from(new Set([...Object.keys(propsA), ...Object.keys(propsB)])).sort()
    const mergedProps: Record<string, JsonSchema> = Object.create(null)
    for (const key of allKeys) {
      if (Object.hasOwn(propsA, key) && Object.hasOwn(propsB, key)) {
        mergedProps[key] = mergeJsonSchemas(propsA[key], propsB[key])
      } else {
        mergedProps[key] = cloneSchema(Object.hasOwn(propsA, key) ? propsA[key] : propsB[key])
      }
    }
    const reqA = Array.isArray(a.required) ? (a.required as string[]) : []
    const reqB = Array.isArray(b.required) ? (b.required as string[]) : []
    const commonReq = reqA.filter((k) => reqB.includes(k)).sort()
    const out: JsonSchema = { type: 'object', properties: mergedProps }
    if (commonReq.length > 0) out.required = commonReq
    return out
  }

  if (a.type === 'array' && b.type === 'array') {
    const itemsA = isPlainObject(a.items) ? a.items : {}
    const itemsB = isPlainObject(b.items) ? b.items : {}
    return { type: 'array', items: mergeJsonSchemas(itemsA, itemsB) }
  }

  if (
    typeof a.type === 'string' &&
    typeof b.type === 'string' &&
    Object.keys(a).length === 1 &&
    Object.keys(b).length === 1
  ) {
    if (
      (a.type === 'integer' && b.type === 'number') ||
      (a.type === 'number' && b.type === 'integer')
    ) {
      return { type: 'number' }
    }
    const pair = [a.type, b.type].sort()
    return { anyOf: [{ type: pair[0] }, { type: pair[1] }] }
  }

  const variants = [...flattenVariants(a), ...flattenVariants(b)]
  const objs: JsonSchema[] = []
  const arrs: JsonSchema[] = []
  const prims = new Set<string>()
  const others = new Map<string, JsonSchema>()

  for (const v of variants) {
    if (v.type === 'object') objs.push(v)
    else if (v.type === 'array') arrs.push(v)
    else if (typeof v.type === 'string' && Object.keys(v).length === 1) prims.add(v.type)
    else others.set(JSON.stringify(v), v)
  }

  if (prims.has('integer') && prims.has('number')) prims.delete('integer')

  const mergedList: JsonSchema[] = Array.from(prims)
    .sort()
    .map((t) => ({ type: t }))

  if (objs.length > 0) {
    let accObj = objs[0]
    for (let i = 1; i < objs.length; i++) {
      accObj = mergeJsonSchemas(accObj, objs[i])
    }
    mergedList.push(accObj)
  }

  if (arrs.length > 0) {
    let accArr = arrs[0]
    for (let i = 1; i < arrs.length; i++) {
      accArr = mergeJsonSchemas(accArr, arrs[i])
    }
    mergedList.push(accArr)
  }

  for (const k of Array.from(others.keys()).sort()) {
    mergedList.push(others.get(k)!)
  }

  if (mergedList.length === 1) return mergedList[0]
  return { anyOf: mergedList }
}

export function synthesizeOpenApi(endpoints: EndpointNodeData[]): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = Object.create(null)

  const sortedEndpoints = [...endpoints].sort((a, b) =>
    `${a.route_template}:${a.http_method}`.localeCompare(`${b.route_template}:${b.http_method}`),
  )

  for (const ep of sortedEndpoints) {
    if (!paths[ep.route_template]) {
      paths[ep.route_template] = {}
    }
    const operation: Record<string, unknown> = {
      summary: `${ep.http_method} ${ep.route_template}`,
      'x-argus-service': ep.service,
      'x-argus-runtime': ep.runtime,
      responses: {},
    }

    const parameterNames = new Set(Array.from(ep.route_template.matchAll(/\{([^{}]+)\}/g), match => match[1]))
    if (parameterNames.size > 0) {
      operation.parameters = Array.from(parameterNames, name => ({
        name, in: 'path', required: true, schema: { type: 'string' },
      }))
    }

    if (ep.request_schema && Object.keys(ep.request_schema).length > 0) {
      operation.requestBody = {
        content: {
          'application/json': {
            schema: ep.request_schema,
          },
        },
      }
    }

    const responses: Record<string, unknown> = {}
    const statuses = ep.status_codes.length > 0 ? ep.status_codes : [200]
    for (const status of statuses) {
      const statusStr = String(status)
      const schemaForStatus =
        ep.response_schemas_by_status[statusStr] ?? ep.response_schema
      const respObj: Record<string, unknown> = {
        description: `Observed HTTP ${statusStr}`,
      }
      if (schemaForStatus && Object.keys(schemaForStatus).length > 0) {
        respObj.content = {
          'application/json': {
            schema: schemaForStatus,
          },
        }
      }
      responses[statusStr] = respObj
    }
    operation.responses = responses
    paths[ep.route_template][ep.http_method.toLowerCase()] = operation
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Argus Living Contract',
      version: '0.1.0',
      description:
        'Auto-synthesized locally inside your browser using Argus deterministic Payload Schema inference and commutative merging.',
    },
    paths,
  }
}

export function evaluateEndpointAgainstContract(
  ep: EndpointNodeData,
  committedContract: Record<string, unknown> | null,
): { isShadow: boolean; hasDrift: boolean; driftReasons: string[] } {
  if (!committedContract || !isPlainObject(committedContract.paths)) {
    return { isShadow: false, hasDrift: false, driftReasons: [] }
  }
  const paths = committedContract.paths as Record<string, unknown>
  const pathSpec = paths[ep.route_template]
  const methodKey = ep.http_method.toLowerCase()

  if (!isPlainObject(pathSpec) || !isPlainObject(pathSpec[methodKey])) {
    return {
      isShadow: true,
      hasDrift: false,
      driftReasons: [`Endpoint ${ep.http_method} ${ep.route_template} missing from committed OpenAPI Contract.`],
    }
  }

  const opSpec = pathSpec[methodKey] as Record<string, unknown>
  const driftReasons: string[] = []
  const declaredResponses = isPlainObject(opSpec.responses)
    ? (opSpec.responses as Record<string, unknown>)
    : {}
  const declaredStatusSet = new Set(Object.keys(declaredResponses))

  if (declaredStatusSet.size > 0) {
    for (const status of ep.status_codes) {
      if (!declaredStatusSet.has(String(status))) {
        driftReasons.push(`Undocumented HTTP ${status} status observed at runtime`)
      }
    }
  }

  // Check if response payload includes properties not declared in the committed 200/201 schema
  const primaryStatus = ep.status_codes.find((s) => declaredResponses[String(s)])
  if (primaryStatus !== undefined) {
    const respEntry = declaredResponses[String(primaryStatus)]
    if (
      isPlainObject(respEntry) &&
      isPlainObject(respEntry.content) &&
      isPlainObject((respEntry.content as Record<string, unknown>)['application/json'])
    ) {
      const jsonMedia = (respEntry.content as Record<string, unknown>)['application/json'] as Record<
        string,
        unknown
      >
      const declaredSchema = isPlainObject(jsonMedia.schema) ? jsonMedia.schema : null
      const observedSchema =
        ep.response_schemas_by_status[String(primaryStatus)] ?? ep.response_schema
      if (
        declaredSchema &&
        isPlainObject(declaredSchema.properties) &&
        isPlainObject(observedSchema.properties)
      ) {
        const declaredKeys = new Set(Object.keys(declaredSchema.properties))
        for (const obsKey of Object.keys(observedSchema.properties)) {
          if (!declaredKeys.has(obsKey)) {
            driftReasons.push(`Undocumented response property "${obsKey}" observed`)
          }
        }
      }
    }
  }

  return {
    isShadow: false,
    hasDrift: driftReasons.length > 0,
    driftReasons,
  }
}
