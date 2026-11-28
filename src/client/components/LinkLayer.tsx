import React from 'react'
import EdgeMarkers, { markerUrl } from './EdgeMarkers'
import { dashFor, edgeGeometry, isDouble, midpoint, pathFor } from '../utils/edges'
import type { LinkRecord, LinkTypeRecord, NodeGeometry, Selection } from '../utils/types'

interface Props {
    links: LinkRecord[]
    linkTypes: Record<string, LinkTypeRecord>
    positions: Record<string, { x: number; y: number }>
    geometry: Record<string, NodeGeometry>
    width: number
    height: number
    selected: Selection | null
    onSelect: (selection: Selection) => void
}

/** SVG edge layer. Rendered behind the node boxes (see canvas.css z-index). */
export default function LinkLayer({
    links,
    linkTypes,
    positions,
    geometry,
    width,
    height,
    selected,
    onSelect,
}: Props) {
    return (
        <svg className="mg-edges" width={width} height={height} role="group" aria-label="Links">
            <EdgeMarkers />
            {links.map((link) => {
                const edge = edgeGeometry(link, positions, geometry)
                if (!edge) {
                    return null
                }
                const type = linkTypes[link.type]
                const dash = dashFor(type ? type.line_style : '')
                const isSelected = !!selected && selected.kind === 'link' && selected.id === link.sys_id
                const label =
                    'Link ' + (link.name || '(unnamed)') + (type ? ', line style ' + (type.line_style || 'solid') : '')
                const offsets = isDouble(type ? type.line_style : '') ? [-1.75, 1.75] : [0]
                const mid = midpoint(edge)
                const select = () => onSelect({ kind: 'link', id: link.sys_id })
                return (
                    <g
                        key={link.sys_id}
                        className={'mg-edge' + (isSelected ? ' is-selected' : '')}
                        tabIndex={0}
                        role="button"
                        aria-label={label}
                        onClick={select}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                select()
                            }
                        }}
                    >
                        <title>{label}</title>
                        <path className="mg-edge__hit" d={pathFor(edge, 0)} />
                        {offsets.map((offset, index) => (
                            <path
                                key={index}
                                className="mg-edge__line"
                                d={pathFor(edge, offset)}
                                strokeDasharray={dash}
                                markerStart={index === 0 ? markerUrl(type ? type.source_arrow : '') : undefined}
                                markerEnd={index === 0 ? markerUrl(type ? type.target_arrow : '') : undefined}
                            />
                        ))}
                        {isSelected ? (
                            <text className="mg-edge__label" x={mid.x} y={mid.y - 8} textAnchor="middle">
                                {link.name || '(unnamed link)'}
                            </text>
                        ) : null}
                    </g>
                )
            })}
        </svg>
    )
}
