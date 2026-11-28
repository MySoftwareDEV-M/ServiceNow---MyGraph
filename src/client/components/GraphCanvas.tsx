import React, { useCallback, useMemo, useRef, useState } from 'react'
import LinkLayer from './LinkLayer'
import NodeBox from './NodeBox'
import { byId } from '../utils/styles'
import type { EntryRecord, GraphPayload, NodeGeometry, Selection } from '../utils/types'
import type { Visibility } from '../utils/visibility'

interface Props {
    data: GraphPayload
    visibility: Visibility
    positions: Record<string, { x: number; y: number }>
    selected: Selection | null
    onSelect: (selection: Selection) => void
    onSetPosition: (nodeId: string, x: number, y: number) => void
    onNudge: (nodeId: string, dx: number, dy: number) => void
}

function sameGeometry(a: NodeGeometry, b: NodeGeometry): boolean {
    if (Math.abs(a.w - b.w) > 0.5 || Math.abs(a.h - b.h) > 0.5) {
        return false
    }
    const keysA = Object.keys(a.rows)
    const keysB = Object.keys(b.rows)
    if (keysA.length !== keysB.length) {
        return false
    }
    return keysA.every((key) => {
        const rowA = a.rows[key]
        const rowB = b.rows[key]
        return !!rowB && Math.abs(rowA.top - rowB.top) <= 0.5 && Math.abs(rowA.height - rowB.height) <= 0.5
    })
}

export default function GraphCanvas({
    data,
    visibility,
    positions,
    selected,
    onSelect,
    onSetPosition,
    onNudge,
}: Props) {
    const [geometry, setGeometry] = useState<Record<string, NodeGeometry>>({})
    const [draggingId, setDraggingId] = useState<string | null>(null)
    const dragRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number } | null>(null)
    const panRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
    const scrollRef = useRef<HTMLDivElement | null>(null)

    const handleGeometry = useCallback((nodeId: string, next: NodeGeometry) => {
        setGeometry((previous) => {
            const current = previous[nodeId]
            if (current && sameGeometry(current, next)) {
                return previous
            }
            const merged: Record<string, NodeGeometry> = { ...previous }
            merged[nodeId] = next
            return merged
        })
    }, [])

    const nodeTypes = useMemo(() => byId(data.nodeTypes), [data.nodeTypes])
    const entryTypes = useMemo(() => byId(data.entryTypes), [data.entryTypes])
    const linkTypes = useMemo(() => byId(data.linkTypes), [data.linkTypes])

    const visibleNodes = useMemo(
        () => data.nodes.filter((node) => visibility.nodes[node.sys_id] && positions[node.sys_id]),
        [data.nodes, visibility, positions],
    )

    const entriesByNode = useMemo(() => {
        const map: Record<string, EntryRecord[]> = {}
        data.entries.forEach((entry) => {
            if (!visibility.entries[entry.sys_id]) {
                return
            }
            if (!map[entry.node]) {
                map[entry.node] = []
            }
            map[entry.node].push(entry)
        })
        Object.keys(map).forEach((nodeId) => {
            map[nodeId].sort(
                (a, b) => (a.order || 0) - (b.order || 0) || (a.name || '').localeCompare(b.name || ''),
            )
        })
        return map
    }, [data.entries, visibility])

    const visibleLinks = useMemo(
        () => data.links.filter((link) => visibility.links[link.sys_id]),
        [data.links, visibility],
    )

    const bounds = useMemo(() => {
        let width = 1200
        let height = 760
        visibleNodes.forEach((node) => {
            const position = positions[node.sys_id]
            const measured = geometry[node.sys_id]
            width = Math.max(width, position.x + ((measured && measured.w) || 240) + 280)
            height = Math.max(height, position.y + ((measured && measured.h) || 140) + 220)
        })
        return { width: width, height: height }
    }, [visibleNodes, positions, geometry])

    const handleDragStart = (nodeId: string, clientX: number, clientY: number) => {
        const position = positions[nodeId] || { x: 0, y: 0 }
        dragRef.current = {
            id: nodeId,
            startX: clientX,
            startY: clientY,
            originX: position.x,
            originY: position.y,
        }
        setDraggingId(nodeId)
    }

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current
        if (drag) {
            onSetPosition(
                drag.id,
                Math.max(0, drag.originX + (event.clientX - drag.startX)),
                Math.max(0, drag.originY + (event.clientY - drag.startY)),
            )
            return
        }
        const pan = panRef.current
        if (pan && scrollRef.current) {
            scrollRef.current.scrollLeft = pan.left - (event.clientX - pan.x)
            scrollRef.current.scrollTop = pan.top - (event.clientY - pan.y)
        }
    }

    const endPointer = () => {
        dragRef.current = null
        panRef.current = null
        setDraggingId(null)
    }

    const handleSurfacePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget || !scrollRef.current) {
            return
        }
        panRef.current = {
            x: event.clientX,
            y: event.clientY,
            left: scrollRef.current.scrollLeft,
            top: scrollRef.current.scrollTop,
        }
    }

    return (
        <div
            className="mg-canvas"
            ref={scrollRef}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointer}
            onPointerLeave={endPointer}
        >
            <div
                className="mg-canvas__surface"
                style={{ width: bounds.width + 'px', height: bounds.height + 'px' }}
                onPointerDown={handleSurfacePointerDown}
            >
                <LinkLayer
                    links={visibleLinks}
                    linkTypes={linkTypes}
                    positions={positions}
                    geometry={geometry}
                    width={bounds.width}
                    height={bounds.height}
                    selected={selected}
                    onSelect={onSelect}
                />
                {visibleNodes.map((node) => (
                    <NodeBox
                        key={node.sys_id}
                        node={node}
                        entries={entriesByNode[node.sys_id] || []}
                        nodeType={nodeTypes[node.type]}
                        entryTypes={entryTypes}
                        x={positions[node.sys_id].x}
                        y={positions[node.sys_id].y}
                        selected={selected}
                        dragging={draggingId === node.sys_id}
                        onSelect={onSelect}
                        onGeometry={handleGeometry}
                        onDragStart={handleDragStart}
                        onNudge={onNudge}
                    />
                ))}
            </div>
        </div>
    )
}
