import type { LinkRecord, NodeGeometry } from './types'

export interface Rect {
    x: number
    y: number
    w: number
    h: number
}

export interface Point {
    x: number
    y: number
}

export interface EdgeGeometry {
    source: Point
    target: Point
    loop: boolean
}

export const DEFAULT_SIZE = { w: 240, h: 120 }

export function rectFor(
    nodeId: string,
    positions: Record<string, Point>,
    geometry: Record<string, NodeGeometry>
): Rect | null {
    const position = positions[nodeId]
    if (!position) {
        return null
    }
    const measured = geometry[nodeId]
    return {
        x: position.x,
        y: position.y,
        w: (measured && measured.w) || DEFAULT_SIZE.w,
        h: (measured && measured.h) || DEFAULT_SIZE.h,
    }
}

export function center(rect: Rect): Point {
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 }
}

function rowCenter(rect: Rect, row: { top: number; height: number }): Point {
    return { x: rect.x + rect.w / 2, y: rect.y + row.top + row.height / 2 }
}

/** Point where the line from the box centre towards `towards` leaves the box. */
export function borderIntersect(rect: Rect, towards: Point): Point {
    const middle = center(rect)
    const dx = towards.x - middle.x
    const dy = towards.y - middle.y
    if (dx === 0 && dy === 0) {
        return middle
    }
    const scaleX = dx !== 0 ? rect.w / 2 / Math.abs(dx) : Number.POSITIVE_INFINITY
    const scaleY = dy !== 0 ? rect.h / 2 / Math.abs(dy) : Number.POSITIVE_INFINITY
    const scale = Math.min(scaleX, scaleY)
    return { x: middle.x + dx * scale, y: middle.y + dy * scale }
}

/** Anchor on the left or right border, at the vertical centre of an entry row. */
export function sideAnchor(rect: Rect, row: { top: number; height: number }, towards: Point): Point {
    const y = rect.y + row.top + row.height / 2
    const x = towards.x >= rect.x + rect.w / 2 ? rect.x + rect.w : rect.x
    return { x: x, y: y }
}

function rowFor(
    nodeId: string,
    entryId: string,
    geometry: Record<string, NodeGeometry>
): { top: number; height: number } | undefined {
    if (!entryId) {
        return undefined
    }
    const measured = geometry[nodeId]
    return measured && measured.rows ? measured.rows[entryId] : undefined
}

/**
 * An edge end attaches to the node border by default and to the measured
 * entry row when source_entry / target_entry is populated.
 */
export function edgeGeometry(
    link: LinkRecord,
    positions: Record<string, Point>,
    geometry: Record<string, NodeGeometry>
): EdgeGeometry | null {
    const sourceRect = rectFor(link.source, positions, geometry)
    const targetRect = rectFor(link.target, positions, geometry)
    if (!sourceRect || !targetRect) {
        return null
    }

    const sourceRow = rowFor(link.source, link.source_entry, geometry)
    const targetRow = rowFor(link.target, link.target_entry, geometry)
    const sourceRef = sourceRow ? rowCenter(sourceRect, sourceRow) : center(sourceRect)
    const targetRef = targetRow ? rowCenter(targetRect, targetRow) : center(targetRect)

    if (link.source === link.target) {
        const away = { x: sourceRect.x + sourceRect.w + 120, y: sourceRef.y }
        return {
            source: sourceRow
                ? sideAnchor(sourceRect, sourceRow, away)
                : { x: sourceRect.x + sourceRect.w, y: sourceRect.y + sourceRect.h * 0.35 },
            target: targetRow
                ? sideAnchor(targetRect, targetRow, away)
                : { x: targetRect.x + targetRect.w, y: targetRect.y + targetRect.h * 0.65 },
            loop: true,
        }
    }

    return {
        source: sourceRow ? sideAnchor(sourceRect, sourceRow, targetRef) : borderIntersect(sourceRect, targetRef),
        target: targetRow ? sideAnchor(targetRect, targetRow, sourceRef) : borderIntersect(targetRect, sourceRef),
        loop: false,
    }
}

export function pathFor(edge: EdgeGeometry, offset: number): string {
    if (edge.loop) {
        const reach = 110 + offset * 6
        return (
            'M ' +
            edge.source.x +
            ' ' +
            edge.source.y +
            ' C ' +
            (edge.source.x + reach) +
            ' ' +
            (edge.source.y - 30) +
            ', ' +
            (edge.target.x + reach) +
            ' ' +
            (edge.target.y + 30) +
            ', ' +
            edge.target.x +
            ' ' +
            edge.target.y
        )
    }
    const dx = edge.target.x - edge.source.x
    const dy = edge.target.y - edge.source.y
    const length = Math.sqrt(dx * dx + dy * dy) || 1
    const nx = (-dy / length) * offset
    const ny = (dx / length) * offset
    return (
        'M ' +
        (edge.source.x + nx) +
        ' ' +
        (edge.source.y + ny) +
        ' L ' +
        (edge.target.x + nx) +
        ' ' +
        (edge.target.y + ny)
    )
}

export function midpoint(edge: EdgeGeometry): Point {
    return { x: (edge.source.x + edge.target.x) / 2, y: (edge.source.y + edge.target.y) / 2 }
}

/** All five line_style values. `double` is drawn as two offset strokes. */
export function dashFor(lineStyle?: string): string | undefined {
    switch (String(lineStyle || 'solid')) {
        case 'dashed':
            return '8 5'
        case 'dotted':
            return '2 4'
        case 'dash_dot':
            return '10 4 2 4'
        default:
            return undefined
    }
}

export function isDouble(lineStyle?: string): boolean {
    return String(lineStyle || '') === 'double'
}
