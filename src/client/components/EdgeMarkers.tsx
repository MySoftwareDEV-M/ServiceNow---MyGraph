import React from 'react'

/** All eight arrowhead values, usable as marker-start and marker-end. */
const MARKERS: { name: string; refX: number; shape: React.ReactNode }[] = [
    { name: 'arrow', refX: 11, shape: <path d="M1,1 L11,6 L1,11 Z" fill="var(--mg-edge)" /> },
    {
        name: 'open_arrow',
        refX: 11,
        shape: (
            <path
                d="M2,1 L11,6 L2,11"
                fill="none"
                stroke="var(--mg-edge)"
                strokeWidth={1.6}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        ),
    },
    { name: 'circle', refX: 10, shape: <circle cx={6} cy={6} r={4} fill="var(--mg-edge)" /> },
    {
        name: 'hollow_circle',
        refX: 10,
        shape: <circle cx={6} cy={6} r={3.6} fill="var(--mg-surface)" stroke="var(--mg-edge)" strokeWidth={1.4} />,
    },
    { name: 'diamond', refX: 11, shape: <path d="M1,6 L6,1.5 L11,6 L6,10.5 Z" fill="var(--mg-edge)" /> },
    {
        name: 'hollow_diamond',
        refX: 11,
        shape: (
            <path
                d="M1.6,6 L6,2 L10.4,6 L6,10 Z"
                fill="var(--mg-surface)"
                stroke="var(--mg-edge)"
                strokeWidth={1.4}
            />
        ),
    },
    {
        name: 'bar',
        refX: 10,
        shape: <path d="M10,1.5 L10,10.5" stroke="var(--mg-edge)" strokeWidth={2} strokeLinecap="round" />,
    },
]

export function markerUrl(kind?: string): string | undefined {
    const name = String(kind || 'none')
    if (name === 'none' || !MARKERS.some((marker) => marker.name === name)) {
        return undefined
    }
    return 'url(#mg-marker-' + name + ')'
}

export default function EdgeMarkers() {
    return (
        <defs>
            {MARKERS.map((marker) => (
                <marker
                    key={marker.name}
                    id={'mg-marker-' + marker.name}
                    viewBox="0 0 12 12"
                    refX={marker.refX}
                    refY={6}
                    markerWidth={12}
                    markerHeight={12}
                    markerUnits="userSpaceOnUse"
                    orient="auto-start-reverse"
                >
                    {marker.shape}
                </marker>
            ))}
        </defs>
    )
}
