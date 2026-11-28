/**
 * Node / entry fill colours come from the data, so the foreground has to be
 * computed to stay readable. We pick whichever of the Horizon near-black or
 * white text colour has the better WCAG contrast ratio against the fill.
 */
const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

export type Rgb = [number, number, number]

const DARK_TEXT: Rgb = [16, 23, 26]
const LIGHT_TEXT: Rgb = [255, 255, 255]

export function parseHex(input?: string): Rgb | null {
    if (!input) {
        return null
    }
    const match = HEX.exec(String(input).trim())
    if (!match) {
        return null
    }
    let hex = match[1]
    if (hex.length === 3) {
        hex = hex
            .split('')
            .map((char) => char + char)
            .join('')
    }
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
}

function channel(part: number): number {
    const scaled = part / 255
    return scaled <= 0.04045 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4)
}

export function relativeLuminance(rgb: Rgb): number {
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
}

export function contrastRatio(a: Rgb, b: Rgb): number {
    const la = relativeLuminance(a)
    const lb = relativeLuminance(b)
    const lighter = Math.max(la, lb)
    const darker = Math.min(la, lb)
    return (lighter + 0.05) / (darker + 0.05)
}

/** Fill to use for a box: the data colour, or a themed surface when unset. */
export function fillFor(background?: string): string {
    return parseHex(background) ? String(background).trim() : 'var(--mg-surface-alt)'
}

/** Readable foreground for a data driven fill. */
export function textOn(background?: string): string {
    const rgb = parseHex(background)
    if (!rgb) {
        return 'var(--mg-text)'
    }
    return contrastRatio(rgb, DARK_TEXT) >= contrastRatio(rgb, LIGHT_TEXT) ? 'rgb(16, 23, 26)' : 'rgb(255, 255, 255)'
}

/** Border that stays visible on top of a data driven fill. */
export function borderOn(background?: string): string {
    const rgb = parseHex(background)
    if (!rgb) {
        return 'var(--mg-border)'
    }
    return contrastRatio(rgb, DARK_TEXT) >= contrastRatio(rgb, LIGHT_TEXT)
        ? 'rgba(16, 23, 26, 0.45)'
        : 'rgba(255, 255, 255, 0.6)'
}

/** Contrast ratio against the chosen foreground — exposed for diagnostics. */
export function achievedContrast(background?: string): number {
    const rgb = parseHex(background)
    if (!rgb) {
        return 0
    }
    return Math.max(contrastRatio(rgb, DARK_TEXT), contrastRatio(rgb, LIGHT_TEXT))
}
