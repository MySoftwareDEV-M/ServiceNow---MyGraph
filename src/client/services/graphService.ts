import type { FilterSet, GraphPayload, GraphSummary, Position, TableSchema } from '../utils/types'

const BASE = '/api/x_894404_mygraph/mygraph'

function headers(): Record<string, string> {
    return {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-UserToken': (window as any).g_ck || '',
    }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(BASE + path, {
        credentials: 'same-origin',
        headers: headers(),
        ...(init || {}),
    })
    let body: any = null
    try {
        body = await response.json()
    } catch (parseError) {
        body = null
    }
    if (!response.ok) {
        const detail = (body && (body.error || (body.result && body.result.error))) || response.statusText
        throw new Error('MyGraph API ' + path + ' failed (' + response.status + '): ' + detail)
    }
    if (!body || typeof body.result === 'undefined') {
        throw new Error('MyGraph API ' + path + ' returned no result')
    }
    // Scripted REST APIs wrap `response.setBody(...)` in a `result` envelope.
    // Unwrap one extra level so the client works whether or not the handler
    // also wrapped its payload.
    let payload: any = body.result
    while (
        payload &&
        typeof payload === 'object' &&
        !Array.isArray(payload) &&
        Object.keys(payload).length === 1 &&
        typeof payload.result !== 'undefined'
    ) {
        payload = payload.result
    }
    return payload as T
}

export async function listGraphs(): Promise<GraphSummary[]> {
    const graphs = await call<GraphSummary[]>('/graphs')
    return Array.isArray(graphs) ? graphs : []
}

export function getSchema(table: string): Promise<TableSchema> {
    return call<TableSchema>('/schema/' + encodeURIComponent(table))
}

export function getGraph(graphId: string): Promise<GraphPayload> {
    return call<GraphPayload>('/graph/' + encodeURIComponent(graphId))
}

export function getGraphWithFilters(graphId: string, filters: FilterSet): Promise<GraphPayload> {
    return call<GraphPayload>('/graph/' + encodeURIComponent(graphId) + '/view', {
        method: 'POST',
        body: JSON.stringify(filters),
    })
}

export function savePositions(
    graphId: string,
    positions: Position[]
): Promise<{ saved: number; droppedOrphans: number; droppedInvalid: number; positions: Position[] }> {
    return call('/graph/' + encodeURIComponent(graphId) + '/positions', {
        method: 'PUT',
        body: JSON.stringify({ positions: positions }),
    })
}

export function saveFilters(graphId: string, filters: FilterSet): Promise<{ saved: boolean; filters: FilterSet }> {
    return call('/graph/' + encodeURIComponent(graphId) + '/filters', {
        method: 'PUT',
        body: JSON.stringify(filters),
    })
}

export function searchReferences(
    table: string,
    term: string
): Promise<{ table: string; records: { sys_id: string; display: string }[] }> {
    const query = '?q=' + encodeURIComponent(term || '') + '&limit=20'
    return call('/references/' + encodeURIComponent(table) + query)
}
