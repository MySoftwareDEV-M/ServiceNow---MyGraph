import type { CSSProperties } from 'react'
import { borderOn, fillFor, textOn } from './colors'
import type { StyleType } from './types'

/** All six shape values from the Node Type / Node Entry Type choice lists. */
const SHAPE_STYLES: Record<string, CSSProperties> = {
    rectangle: {},
    rounded_rectangle: { borderRadius: 'var(--now-container-card--border-radius, 8px)' },
    ellipse: {
        clipPath: 'ellipse(50% 50% at 50% 50%)',
        borderRadius: '50%',
        paddingInline: 'var(--now-static-space--xxl, 2rem)',
        paddingBlock: 'var(--now-static-space--xl, 1.5rem)',
    },
    diamond: {
        clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
        paddingInline: 'var(--now-static-space--3xl, 2.5rem)',
        paddingBlock: 'var(--now-static-space--xxl, 2rem)',
    },
    hexagon: {
        clipPath: 'polygon(14% 0%, 86% 0%, 100% 50%, 86% 100%, 14% 100%, 0% 50%)',
        paddingInline: 'var(--now-static-space--xxl, 2rem)',
    },
    parallelogram: {
        clipPath: 'polygon(10% 0%, 100% 0%, 90% 100%, 0% 100%)',
        paddingInline: 'var(--now-static-space--xxl, 2rem)',
    },
}

/** All six text style values. */
const TEXT_STYLES: Record<string, CSSProperties> = {
    normal: {},
    bold: { fontWeight: 700 },
    italic: { fontStyle: 'italic' },
    bold_italic: { fontWeight: 700, fontStyle: 'italic' },
    uppercase: { textTransform: 'uppercase', letterSpacing: '0.03em' },
    bold_uppercase: { fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' },
}

export function shapeStyle(shape?: string): CSSProperties {
    return SHAPE_STYLES[String(shape || 'rectangle')] || SHAPE_STYLES.rectangle
}

export function textStyle(style?: string): CSSProperties {
    return TEXT_STYLES[String(style || 'normal')] || TEXT_STYLES.normal
}

/** Combined fill + readable foreground + visible border for a styled box. */
export function boxStyle(type?: StyleType): CSSProperties {
    const background = type ? type.background_color : ''
    return {
        background: fillFor(background),
        color: textOn(background),
        borderColor: borderOn(background),
        ...shapeStyle(type ? type.shape : 'rectangle'),
    }
}

export function byId<T extends { sys_id: string }>(records: T[]): Record<string, T> {
    const map: Record<string, T> = {}
    records.forEach((record) => {
        map[record.sys_id] = record
    })
    return map
}
