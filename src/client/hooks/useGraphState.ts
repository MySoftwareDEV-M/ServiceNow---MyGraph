import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../services/graphService'
import { autoLayout, positionsToMap } from '../utils/layout'
import { emptyGroup, parse } from '../utils/query'
import type { ConditionGroup } from '../utils/query'
import { EMPTY_FILTERS, FILTER_TABLES, encodeBuilders } from '../utils/filters'
import type { FilterKind } from '../utils/filters'
import { computeVisibility } from '../utils/visibility'
import type { FilterSet, GraphPayload, Position, TableSchema } from '../utils/types'

type PositionMap = Record<string, { x: number; y: number }>
type Builders = Record<FilterKind, ConditionGroup[]>

function freshBuilders(): Builders {
    return { nodes: [emptyGroup()], entries: [emptyGroup()], links: [emptyGroup()] }
}

function seedBuilders(payload: GraphPayload): Builders {
    const graph = payload.graph
    return {
        nodes: parse(graph ? graph.filter_nodes : ''),
        entries: parse(graph ? graph.filter_node_entries : ''),
        links: parse(graph ? graph.filter_links : ''),
    }
}

/** Stored positions win, dragged positions win over those, the rest is auto. */
function buildPositions(payload: GraphPayload, current: PositionMap | null) {
    const stored = positionsToMap(payload.positions)
    const next: PositionMap = {}
    Object.keys(stored).forEach((id) => {
        next[id] = { x: stored[id].x, y: stored[id].y }
    })
    if (current) {
        Object.keys(current).forEach((id) => {
            next[id] = current[id]
        })
    }
    const auto = autoLayout(payload.nodes, payload.links, next)
    Object.keys(auto).forEach((id) => {
        next[id] = auto[id]
    })
    return { positions: next, baseline: stored }
}

export default function useGraphState(graphId: string | null) {
    const [data, setData] = useState<GraphPayload | null>(null)
    const [loading, setLoading] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [status, setStatus] = useState('')
    const [dirty, setDirty] = useState(false)
    const [positions, setPositions] = useState<PositionMap>({})
    const [baseline, setBaseline] = useState<Record<string, Position>>({})
    const [schemas, setSchemas] = useState<Record<string, TableSchema | undefined>>({})
    const [builders, setBuilders] = useState<Builders>(freshBuilders())

    const load = useCallback(async () => {
        if (!graphId) {
            setData(null)
            return
        }
        setLoading(true)
        setError('')
        setStatus('')
        try {
            const payload = await api.getGraph(graphId)
            if (payload.error) {
                setError(payload.error)
                setData(null)
                return
            }
            const built = buildPositions(payload, null)
            setData(payload)
            setPositions(built.positions)
            setBaseline(built.baseline)
            setBuilders(seedBuilders(payload))
            setDirty(false)
        } catch (loadError) {
            setError(String(loadError))
        } finally {
            setLoading(false)
        }
    }, [graphId])

    useEffect(() => {
        load()
    }, [load])

    useEffect(() => {
        let cancelled = false
        const tables = [FILTER_TABLES.nodes, FILTER_TABLES.entries, FILTER_TABLES.links]
        Promise.all(tables.map((table) => api.getSchema(table).catch(() => undefined)))
            .then((results) => {
                if (cancelled) {
                    return
                }
                const next: Record<string, TableSchema | undefined> = {}
                tables.forEach((table, index) => {
                    next[table] = results[index]
                })
                setSchemas(next)
            })
            .catch(() => undefined)
        return () => {
            cancelled = true
        }
    }, [])

    const applyWith = useCallback(
        async (filters: FilterSet, message: string) => {
            if (!graphId) {
                return
            }
            setBusy(true)
            setError('')
            try {
                const payload = await api.getGraphWithFilters(graphId, filters)
                if (payload.error) {
                    setError(payload.error)
                    return
                }
                const built = buildPositions(payload, positions)
                setData(payload)
                setPositions(built.positions)
                setBaseline(built.baseline)
                setStatus(message)
            } catch (applyError) {
                setError(String(applyError))
            } finally {
                setBusy(false)
            }
        },
        [graphId, positions]
    )

    const applyFilters = useCallback(() => {
        return applyWith(encodeBuilders(builders), 'Filters applied for this session — not saved to the graph.')
    }, [applyWith, builders])

    const clearFilters = useCallback(() => {
        setBuilders(freshBuilders())
        return applyWith(EMPTY_FILTERS, 'All conditions cleared — everything is shown.')
    }, [applyWith])

    const persistFilters = useCallback(async () => {
        if (!graphId) {
            return
        }
        const filters = encodeBuilders(builders)
        setBusy(true)
        setError('')
        try {
            await api.saveFilters(graphId, filters)
            setData((previous) =>
                previous && previous.graph ? { ...previous, graph: { ...previous.graph, ...filters } } : previous
            )
            setStatus('Filters saved onto the graph record.')
        } catch (saveError) {
            setError(String(saveError))
        } finally {
            setBusy(false)
        }
    }, [graphId, builders])

    const saveLayout = useCallback(async () => {
        if (!graphId) {
            return
        }
        setBusy(true)
        setError('')
        try {
            const list: Position[] = Object.keys(positions).map((id) => ({
                node: id,
                x: Math.round(positions[id].x),
                y: Math.round(positions[id].y),
            }))
            const result = await api.savePositions(graphId, list)
            setBaseline(positionsToMap(result.positions || []))
            setDirty(false)
            setData((previous) => (previous ? { ...previous, orphanPositions: [], positionsError: '' } : previous))
            setStatus(
                'Layout saved: ' +
                    result.saved +
                    ' position(s)' +
                    (result.droppedOrphans ? ', ' + result.droppedOrphans + ' orphaned position(s) removed' : '') +
                    '.'
            )
        } catch (saveError) {
            setError(String(saveError))
        } finally {
            setBusy(false)
        }
    }, [graphId, positions])

    const runAutoLayout = useCallback(() => {
        if (!data) {
            return
        }
        const auto = autoLayout(data.nodes, data.links, {})
        setPositions((previous) => ({ ...previous, ...auto }))
        setDirty(true)
        setStatus('Auto-layout applied to every visible node — save the layout to persist it.')
    }, [data])

    const setPosition = useCallback((nodeId: string, x: number, y: number) => {
        setPositions((previous) => {
            const next: PositionMap = { ...previous }
            next[nodeId] = { x: x, y: y }
            return next
        })
        setDirty(true)
    }, [])

    const nudge = useCallback((nodeId: string, dx: number, dy: number) => {
        setPositions((previous) => {
            const current = previous[nodeId] || { x: 0, y: 0 }
            const next: PositionMap = { ...previous }
            next[nodeId] = { x: Math.max(0, current.x + dx), y: Math.max(0, current.y + dy) }
            return next
        })
        setDirty(true)
    }, [])

    const visibility = useMemo(() => (data ? computeVisibility(data) : null), [data])

    const autoPlaced = useMemo(() => {
        if (!data) {
            return 0
        }
        return data.nodes.filter((node) => positions[node.sys_id] && !baseline[node.sys_id]).length
    }, [data, positions, baseline])

    return {
        data,
        loading,
        busy,
        error,
        status,
        dirty,
        positions,
        schemas,
        builders,
        visibility,
        autoPlaced,
        setBuilders,
        applyFilters,
        clearFilters,
        persistFilters,
        saveLayout,
        runAutoLayout,
        setPosition,
        nudge,
        reload: load,
        clearStatus: () => setStatus(''),
    }
}
