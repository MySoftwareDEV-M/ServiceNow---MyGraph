import React from 'react'
import { Button } from '@servicenow/react-components/Button'

interface Props {
    label: string
    onPress: () => void
    variant?: string
    size?: string
    disabled?: boolean
    tooltip?: string
}

/**
 * Horizon `Button` plus a click wrapper. The platform button renders a real
 * `<button>` inside its shadow root, so the composed native click (mouse,
 * Enter and Space) bubbles up to this span.
 */
export default function ActionButton({ label, onPress, variant = 'secondary', size = 'md', disabled, tooltip }: Props) {
    const handle = (event: React.SyntheticEvent) => {
        event.stopPropagation()
        if (!disabled) {
            onPress()
        }
    }
    const buttonProps: any = {
        label: label,
        variant: variant,
        size: size,
        disabled: !!disabled,
        tooltipContent: tooltip,
    }
    return (
        <span className="mg-action" onClick={handle}>
            <Button {...buttonProps} />
        </span>
    )
}
