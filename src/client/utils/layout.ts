import type { LinkRecord, NodeRecord, Position } from './types'

export const COLUMN_STEP = 320
export const ROW_STEP = 220
export const ORIGIN_X = 40
export const ORIGIN_Y = 40

/**
 * Deterministic layered auto-layout for nodes that have no stored position.
 *
 * - Cycle safe: BFS with a shared visited set, so A -> B -> C -> A terminates.
 * - Deterministic: nodes and neighbours are processed in name/sys_id order.
 * - Never overlaps already positioned nodes: the generated block starts below
 *   the bounding box of the stored positions.
 */
export function autoLayout(
    nodes: NodeRecord[],
    links: LinkRecord[],
    stored: Record<string, { x: number; y: number }>
): Record<string, { x: number; y: number }> {
    const placed: Record<string, { x: number; y: number }> = {}

    const pending = nodes
        .filter((node) => !stored[node.sys_id])
        .sort((a, b) => (a.name || '').localeCompare(b.name || '') || a.sys_id.localeCompare(b.sys_id))

    if (!pending.length) {
        return placed
    }

    const pendingIds: Record<string, boolean> = {}
    pending.forEach((node) => {
        pendingIds[node.sys_id] = true
    })

    const neighbours: Record<string, string[]> = {}
    pending.forEach((node) => {
        neighbours[node.sys_id] = []
    })
    links.forEach((link) => {
        if (!pendingIds[link.source] || !pendingIds[link.target] || link.source === link.target) {
            return
        }
        neighbours[link.source].push(link.target)
        neighbours[link.target].push(link.source)
    })
    Object.keys(neighbours).forEach((id) => {
        neighbours[id] = neighbours[id].sort()
    })

    let baseY = ORIGIN_Y
    const storedList = Object.keys(stored).map((id) => stored[id])
    if (storedList.length) {
        let maxY = -Infinity
        storedList.forEach((position) => {
            maxY = Math.max(maxY, position.y)
        })
        baseY = maxY + ROW_STEP
    }

    const visited: Record<string, boolean> = {}
    let cursorY = baseY

    pending.forEach((root) => {
        if (visited[root.sys_id]) {
            return
        }
        // Breadth first walk of this connected component.
        const levels: string[][] = []
        visited[root.sys_id] = true
        let frontier = [root.sys_id]
        while (frontier.length) {
            levels.push(frontier)
            const next: string[] = []
            frontier.forEach((id) => {
                ;(neighbours[id] || []).forEach((neighbour) => {
                    if (!visited[neighbour]) {
                        visited[neighbour] = true
                        next.push(neighbour)
                    }
                })
            })
            frontier = next.sort()
        }

        let tallest = 1
        levels.forEach((level, levelIndex) => {
            tallest = Math.max(tallest, level.length)
            level.forEach((id, rowIndex) => {
                placed[id] = {
                    x: ORIGIN_X + levelIndex * COLUMN_STEP,
                    y: cursorY + rowIndex * ROW_STEP,
                }
            })
        })
        cursorY += tallest * ROW_STEP
    })

    return placed
}

export function positionsToMap(positions: Position[]): Record<string, Position> {
    const map: Record<string, Position> = {}
    positions.forEach((position) => {
        map[position.node] = position
    })
    return map
}

export function samePositions(
    a: Record<string, { x: number; y: number }>,
    b: Record<string, { x: number; y: number }>
) {
    const keysA = Object.keys(a).sort()
    const keysB = Object.keys(b).sort()
    if (keysA.length !== keysB.length) {
        return false
    }
    for (let index = 0; index < keysA.length; index++) {
        const key = keysA[index]
        if (keysB[index] !== key) {
            return false
        }
        if (Math.round(a[key].x) !== Math.round(b[key].x) || Math.round(a[key].y) !== Math.round(b[key].y)) {
            return false
        }
    }
    return true
}
