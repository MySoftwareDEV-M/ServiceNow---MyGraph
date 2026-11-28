import React from 'react'
import ConditionRow from './ConditionRow'
import { describe, emptyCondition, emptyGroup } from '../utils/query'
import type { Condition, ConditionGroup } from '../utils/query'
import type { SchemaField } from '../utils/types'

interface Props {
    legend: string
    table: string
    fields: SchemaField[]
    groups: ConditionGroup[]
    onChange: (groups: ConditionGroup[]) => void
}

/** Rows joined with AND inside a group, groups joined with OR. */
export default function ConditionBuilder({ legend, table, fields, groups, onChange }: Props) {
    const replaceGroup = (groupId: string, next: ConditionGroup | null) => {
        const result: ConditionGroup[] = []
        groups.forEach((group) => {
            if (group.id !== groupId) {
                result.push(group)
            } else if (next) {
                result.push(next)
            }
        })
        onChange(result.length ? result : [emptyGroup()])
    }

    const updateCondition = (group: ConditionGroup, next: Condition) => {
        replaceGroup(group.id, {
            ...group,
            conditions: group.conditions.map((condition) => (condition.id === next.id ? next : condition)),
        })
    }

    const removeCondition = (group: ConditionGroup, conditionId: string) => {
        const remaining = group.conditions.filter((condition) => condition.id !== conditionId)
        if (!remaining.length) {
            replaceGroup(group.id, groups.length > 1 ? null : { ...group, conditions: [emptyCondition()] })
            return
        }
        replaceGroup(group.id, { ...group, conditions: remaining })
    }

    return (
        <fieldset className="mg-builder">
            <legend className="mg-builder__legend">
                {legend} <span className="mg-builder__table">{table}</span>
            </legend>

            {groups.map((group, groupIndex) => (
                <div key={group.id} className="mg-builder__group">
                    {groupIndex > 0 ? <p className="mg-builder__or">OR</p> : null}
                    {group.conditions.map((condition, conditionIndex) => (
                        <div key={condition.id} className="mg-builder__row">
                            {conditionIndex > 0 ? <p className="mg-builder__and">AND</p> : null}
                            <ConditionRow
                                condition={condition}
                                fields={fields}
                                canRemove={group.conditions.length > 1 || groups.length > 1}
                                onChange={(next) => updateCondition(group, next)}
                                onRemove={() => removeCondition(group, condition.id)}
                            />
                        </div>
                    ))}
                    <button
                        type="button"
                        className="mg-link-button"
                        onClick={() =>
                            replaceGroup(group.id, {
                                ...group,
                                conditions: group.conditions.concat([emptyCondition()]),
                            })
                        }
                    >
                        + Add AND condition
                    </button>
                </div>
            ))}

            <button type="button" className="mg-link-button" onClick={() => onChange(groups.concat([emptyGroup()]))}>
                + Add OR group
            </button>

            <p className="mg-builder__preview">
                <span className="mg-builder__preview-label">Encoded query</span>
                <code>{describe(groups)}</code>
            </p>
        </fieldset>
    )
}
