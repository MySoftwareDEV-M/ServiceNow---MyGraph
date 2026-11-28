import React from 'react'
import ValueField from './ValueField'
import { operatorsForField } from '../utils/query'
import type { Condition } from '../utils/query'
import type { SchemaField } from '../utils/types'

interface Props {
    condition: Condition
    fields: SchemaField[]
    canRemove: boolean
    onChange: (next: Condition) => void
    onRemove: () => void
}

export default function ConditionRow({ condition, fields, canRemove, onChange, onRemove }: Props) {
    const field = fields.filter((candidate) => candidate.name === condition.field)[0]
    const operators = operatorsForField(field)

    if (condition.raw) {
        return (
            <div className="mg-cond mg-cond--raw">
                <p className="mg-cond__raw-text">
                    <span className="mg-cond__raw-tag">kept as typed</span>
                    <code>{condition.raw}</code>
                </p>
                <button type="button" className="mg-link-button" onClick={onRemove}>
                    Remove
                </button>
            </div>
        )
    }

    return (
        <div className="mg-cond">
            <select
                className="mg-input mg-cond__field"
                aria-label="Field"
                value={condition.field}
                onChange={(event) => onChange({ ...condition, field: event.target.value, value: '' })}
            >
                <option value="">— choose field —</option>
                {fields.map((candidate) => (
                    <option key={candidate.name} value={candidate.name}>
                        {candidate.label} ({candidate.name})
                    </option>
                ))}
            </select>
            <select
                className="mg-input mg-cond__op"
                aria-label="Operator"
                value={condition.op}
                onChange={(event) => onChange({ ...condition, op: event.target.value })}
            >
                {operators.map((operator) => (
                    <option key={operator.value} value={operator.value}>
                        {operator.label}
                    </option>
                ))}
            </select>
            <div className="mg-cond__value">
                <ValueField
                    field={field}
                    op={condition.op}
                    value={condition.value}
                    onChange={(value) => onChange({ ...condition, value: value })}
                />
            </div>
            <button
                type="button"
                className="mg-link-button"
                onClick={onRemove}
                disabled={!canRemove}
                aria-label={'Remove condition on ' + (field ? field.label : 'unset field')}
            >
                Remove
            </button>
        </div>
    )
}
