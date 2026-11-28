import type { GraphPayload } from './types'

export interface KindCount {
    shown: number
    hidden: number
    total: number
}

export interface Visibility {
    nodes: Record<string, boolean>
    entries: Record<string, boolean>
    links: Record<string, boolean>
    counts: { nodes: KindCount; entries: KindCount; links: KindCount }
}

/**
 * Cascading visibility, applied on top of the three server side filters:
 *  - an entry needs its own filter AND a visible node
 *  - a link needs its own filter AND every populated endpoint visible
 *    (source node, target node, plus source_entry / target_entry when set)
 * Empty entry fields impose no extra requirement.
 */
export function computeVisibility(payload: GraphPayload): Visibility {
    const nodes: Record<string, boolean> = {}
    payload.nodes.forEach((node) => {
        nodes[node.sys_id] = true
    })

    const entries: Record<string, boolean> = {}
    payload.entries.forEach((entry) => {
        if (nodes[entry.node]) {
            entries[entry.sys_id] = true
        }
    })

    const links: Record<string, boolean> = {}
    payload.links.forEach((link) => {
        const endpointsVisible =
            !!nodes[link.source] &&
            !!nodes[link.target] &&
            (!link.source_entry || !!entries[link.source_entry]) &&
            (!link.target_entry || !!entries[link.target_entry])
        if (endpointsVisible) {
            links[link.sys_id] = true
        }
    })

    const totals = payload.totals || {
        nodes: payload.nodes.length,
        entries: payload.entries.length,
        links: payload.links.length,
    }

    return {
        nodes: nodes,
        entries: entries,
        links: links,
        counts: {
            nodes: count(Object.keys(nodes).length, totals.nodes),
            entries: count(Object.keys(entries).length, totals.entries),
            links: count(Object.keys(links).length, totals.links),
        },
    }
}

function count(shown: number, total: number): KindCount {
    const safeTotal = Math.max(total, shown)
    return { shown: shown, hidden: Math.max(safeTotal - shown, 0), total: safeTotal }
}
