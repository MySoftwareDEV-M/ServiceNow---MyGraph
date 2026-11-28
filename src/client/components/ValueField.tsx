import React from 'react'
import ReferencePicker from './ReferencePicker'
import { isMultiValue, isNumericField, needsValue } from '../utils/query'
import type { SchemaField } from '../utils/types'

interface Props {
    field?: SchemaField
    op: string
    value: string
    onChange: (value: string) => void
}

/** Value editor matched to the field type: choices, references/tags, numbers. */
export default function ValueField({ field, op, value, onChange }: Props) {
    if (!needsValue(op)) {
        return <span className="mg-value-none">no value needed</span>
    }

    const multi = isMultiValue(op)
    const label = (field ? field.label : 'Value') + ' value'

    if (field && field.choices && field.choices.length) {
        if (multi) {
            const picked = String(value || '')
                .split(',')
                .filter((part) => part.length > 0)
            return (
                <select
                    className="mg-input"
                    multiple
                    aria-label={label}
                    value={picked}
                    onChange={(event) => {
                        const chosen: string[] = []
                        const list = event.target.options
                        for (let index = 0; index < list.length; index++) {
                            if (list[index].selected) {
                                chosen.push(list[index].value)
                            }
                        }
                        onChange(chosen.join(','))
                    }}
                >
                    {field.choices.map((choice) => (
                        <option key={choice.value} value={choice.value}>
                            {choice.label}
                        </option>
                    ))}
                </select>
            )
        }
        return (
            <select
                className="mg-input"
                aria-label={label}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="">— select —</option>
                {field.choices.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                        {choice.label}
                    </option>
                ))}
            </select>
        )
    }

    if (field && field.reference) {
        return (
            <ReferencePicker
                table={field.reference}
                multi={multi}
                value={value}
                label={label}
                onChange={onChange}
            />
        )
    }

    if (isNumericField(field)) {
        return (
            <input
                className="mg-input"
                type="number"
                aria-label={label}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        )
    }

    return (
        <input
            className="mg-input"
            type="text"
            aria-label={label}
            placeholder={multi ? 'comma separated values' : 'value'}
            value={value}
            onChange={(event) => onChange(event.target.value)}
        />
    )
}
