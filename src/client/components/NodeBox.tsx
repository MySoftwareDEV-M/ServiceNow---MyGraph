import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { boxStyle, textStyle } from '../utils/styles'
import type { EntryRecord, NodeGeometry, NodeRecord, Selection, StyleType } from '../utils/types'

interface Props {
    /** React list key — declared so the ambient JSX typing accepts it. */
    key?: string
    node: NodeRecord
    entries: EntryRecord[]
    nodeType?: StyleType
    entryTypes: Record<string, StyleType>
    x: number
    y: number
    /** Current canvas zoom factor, used to convert measured sizes back to canvas units. */
    zoom: number
    selected: Selection | null
    dragging: boolean
    onSelect: (selection: Selection) => void
    onGeometry: (nodeId: string, geometry: NodeGeometry) => void
    onDragStart: (nodeId: string, clientX: number, clientY: number) => void
    onNudge: (nodeId: string, dx: number, dy: number) => void
}

const STEP = 10
const FINE_STEP = 1

export default function NodeBox({
    node,
    entries,
    nodeType,
    entryTypes,
    x,
    y,
    zoom,
    selected,
    dragging,
    onSelect,
    onGeometry,
    onDragStart,
    onNudge,
}: Props) {
    const rootRef = useRef<HTMLDivElement | null>(null)
    const rowRefs = useRef<Record<string, HTMLLIElement | null>>({})

    // Real rendered geometry, so edge anchors follow the box as it resizes.
    const report = useCallback(() => {
        const root = rootRef.current
        if (!root) {
            return
        }
        // Bounding rects are in screen pixels, i.e. already scaled by the
        // canvas zoom. Divide by the zoom to get canvas (unscaled) units.
        const scale = zoom > 0 ? zoom : 1
        const base = root.getBoundingClientRect()
        const rows: Record<string, { top: number; height: number }> = {}
        Object.keys(rowRefs.current).forEach((entryId) => {
            const row = rowRefs.current[entryId]
            if (row) {
                const bounds = row.getBoundingClientRect()
                rows[entryId] = { top: (bounds.top - base.top) / scale, height: bounds.height / scale }
            }
        })
        onGeometry(node.sys_id, { w: base.width / scale, h: base.height / scale, rows: rows })
    }, [node.sys_id, onGeometry, zoom])

    useLayoutEffect(report)

    useEffect(() => {
        const root = rootRef.current
        if (!root || typeof ResizeObserver === 'undefined') {
            return undefined
        }
        const observer = new ResizeObserver(() => report())
        observer.observe(root)
        return () => observer.disconnect()
    }, [report])

    const isSelected = !!selected && selected.kind === 'node' && selected.id === node.sys_id

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const step = event.shiftKey ? FINE_STEP : STEP
        if (event.key === 'ArrowLeft') {
            event.preventDefault()
            onNudge(node.sys_id, -step, 0)
        } else if (event.key === 'ArrowRight') {
            event.preventDefault()
            onNudge(node.sys_id, step, 0)
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            onNudge(node.sys_id, 0, -step)
        } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            onNudge(node.sys_id, 0, step)
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect({ kind: 'node', id: node.sys_id })
        }
    }

    return (
        <div
            ref={rootRef}
            className={'mg-node' + (isSelected ? ' is-selected' : '') + (dragging ? ' is-dragging' : '')}
            style={{ left: x + 'px', top: y + 'px' }}
            tabIndex={0}
            role="group"
            aria-label={
                'Node ' +
                (node.name || '(unnamed)') +
                (node.type_label ? ', type ' + node.type_label : '') +
                ', ' +
                entries.length +
                ' entries. Arrow keys move the node, Shift for fine steps.'
            }
            onKeyDown={handleKeyDown}
            onPointerDown={(event) => {
                if (event.button !== 0) {
                    return
                }
                onDragStart(node.sys_id, event.clientX, event.clientY)
            }}
            onClick={() => onSelect({ kind: 'node', id: node.sys_id })}
        >
            <div className="mg-node__fill" style={boxStyle(nodeType)}>
                <h3 className="mg-node__title" style={textStyle(nodeType ? nodeType.text_style : '')}>
                    {node.name || '(unnamed node)'}
                </h3>
                {entries.length ? (
                    <ul className="mg-node__entries">
                        {entries.map((entry) => {
                            const entryType = entryTypes[entry.type]
                            const entrySelected =
                                !!selected && selected.kind === 'entry' && selected.id === entry.sys_id
                            return (
                                <li
                                    key={entry.sys_id}
                                    className="mg-node__row"
                                    ref={(element) => {
                                        rowRefs.current[entry.sys_id] = element
                                    }}
                                >
                                    <button
                                        type="button"
                                        className={'mg-entry' + (entrySelected ? ' is-selected' : '')}
                                        style={{
                                            ...boxStyle(entryType),
                                            ...textStyle(entryType ? entryType.text_style : ''),
                                        }}
                                        onPointerDown={(event) => event.stopPropagation()}
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onSelect({ kind: 'entry', id: entry.sys_id })
                                        }}
                                    >
                                        <span className="mg-entry__name">{entry.name || '(unnamed entry)'}</span>
                                        <span className="mg-entry__meta">{entry.type_label}</span>
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                ) : null}
            </div>
        </div>
    )
}
