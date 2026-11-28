import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import ActionButton from './ActionButton'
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

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const ZOOM_STEP = 1.2
const FIT_PADDING = 40

function clampZoom(value: number): number {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100))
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
    const dragRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number } | null>(
        null,
    )
    const panRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
    const scrollRef = useRef<HTMLDivElement | null>(null)
    const [zoom, setZoom] = useState(1)
    const zoomRef = useRef(1)
    /** Canvas point that must stay under the given viewport point after a zoom change. */
    const anchorRef = useRef<{ canvasX: number; canvasY: number; viewX: number; viewY: number } | null>(null)

    /** Zoom to `next`, keeping the canvas point under (viewX, viewY) fixed. Defaults to the viewport centre. */
    const zoomTo = useCallback((next: number, viewX?: number, viewY?: number) => {
        const scroller = scrollRef.current
        const target = clampZoom(next)
        const current = zoomRef.current
        if (!scroller || target === current) {
            return
        }
        const vx = typeof viewX === 'number' ? viewX : scroller.clientWidth / 2
        const vy = typeof viewY === 'number' ? viewY : scroller.clientHeight / 2
        anchorRef.current = {
            canvasX: (scroller.scrollLeft + vx) / current,
            canvasY: (scroller.scrollTop + vy) / current,
            viewX: vx,
            viewY: vy,
        }
        zoomRef.current = target
        setZoom(target)
    }, [])

    // After the surface has been resized for the new zoom, restore the anchor point.
    useLayoutEffect(() => {
        const anchor = anchorRef.current
        const scroller = scrollRef.current
        if (!anchor || !scroller) {
            return
        }
        anchorRef.current = null
        scroller.scrollLeft = Math.max(0, anchor.canvasX * zoom - anchor.viewX)
        scroller.scrollTop = Math.max(0, anchor.canvasY * zoom - anchor.viewY)
    }, [zoom])

    // Ctrl/Cmd + mouse wheel (and trackpad pinch) zooms around the pointer.
    // Registered natively because React wheel listeners are passive.
    useEffect(() => {
        const scroller = scrollRef.current
        if (!scroller) {
            return undefined
        }
        const onWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) {
                return
            }
            event.preventDefault()
            const rect = scroller.getBoundingClientRect()
            const factor = Math.exp(-event.deltaY * 0.0015)
            zoomTo(zoomRef.current * factor, event.clientX - rect.left, event.clientY - rect.top)
        }
        scroller.addEventListener('wheel', onWheel, { passive: false })
        return () => scroller.removeEventListener('wheel', onWheel)
    }, [zoomTo])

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
            map[nodeId].sort((a, b) => (a.order || 0) - (b.order || 0) || (a.name || '').localeCompare(b.name || ''))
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

    /** Zoom so every visible node fits into the viewport, then scroll to the top left. */
    const fitToView = useCallback(() => {
        const scroller = scrollRef.current
        if (!scroller || !visibleNodes.length) {
            return
        }
        let maxX = 0
        let maxY = 0
        visibleNodes.forEach((node) => {
            const position = positions[node.sys_id]
            const measured = geometry[node.sys_id]
            maxX = Math.max(maxX, position.x + ((measured && measured.w) || 240))
            maxY = Math.max(maxY, position.y + ((measured && measured.h) || 140))
        })
        const target = clampZoom(
            Math.min(scroller.clientWidth / (maxX + FIT_PADDING), scroller.clientHeight / (maxY + FIT_PADDING)),
        )
        anchorRef.current = { canvasX: 0, canvasY: 0, viewX: 0, viewY: 0 }
        zoomRef.current = target
        setZoom(target)
        if (target === zoom) {
            scroller.scrollLeft = 0
            scroller.scrollTop = 0
        }
    }, [visibleNodes, positions, geometry, zoom])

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
            // Pointer deltas are screen pixels; convert to canvas units.
            onSetPosition(
                drag.id,
                Math.max(0, drag.originX + (event.clientX - drag.startX) / zoom),
                Math.max(0, drag.originY + (event.clientY - drag.startY) / zoom),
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
        <div className="mg-canvas-wrap">
            <div className="mg-zoom" role="toolbar" aria-label="Zoom">
                <ActionButton
                    label="−"
                    size="sm"
                    tooltip="Zoom out"
                    disabled={zoom <= MIN_ZOOM}
                    onPress={() => zoomTo(zoom / ZOOM_STEP)}
                />
                <span className="mg-zoom__value" aria-live="polite">
                    {Math.round(zoom * 100)}%
                </span>
                <ActionButton
                    label="+"
                    size="sm"
                    tooltip="Zoom in"
                    disabled={zoom >= MAX_ZOOM}
                    onPress={() => zoomTo(zoom * ZOOM_STEP)}
                />
                <ActionButton label="Fit" size="sm" tooltip="Fit all nodes into view" onPress={fitToView} />
                <ActionButton
                    label="100%"
                    size="sm"
                    tooltip="Reset zoom (Ctrl + mouse wheel zooms too)"
                    disabled={zoom === 1}
                    onPress={() => zoomTo(1)}
                />
            </div>
            <div
                className="mg-canvas"
                ref={scrollRef}
                onPointerMove={handlePointerMove}
                onPointerUp={endPointer}
                onPointerLeave={endPointer}
            >
                {/* Sizer takes the scaled size so the scrollbars match the zoomed content. */}
                <div
                    className="mg-canvas__sizer"
                    style={{ width: bounds.width * zoom + 'px', height: bounds.height * zoom + 'px' }}
                >
                    <div
                        className="mg-canvas__surface"
                        style={{
                            width: bounds.width + 'px',
                            height: bounds.height + 'px',
                            transform: 'scale(' + zoom + ')',
                        }}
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
                                zoom={zoom}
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
            </div>
        </div>
    )
}
