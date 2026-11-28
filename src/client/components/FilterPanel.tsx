import React from 'react'
import ActionButton from './ActionButton'
import ConditionBuilder from './ConditionBuilder'
import type { ConditionGroup } from '../utils/query'
import type { TableSchema } from '../utils/types'
import type { Visibility } from '../utils/visibility'
import { FILTER_KINDS, FILTER_LABELS, FILTER_TABLES } from '../utils/filters'
import type { FilterKind } from '../utils/filters'

const TABS = FILTER_KINDS.map((kind) => ({ kind: kind, label: FILTER_LABELS[kind] }))

interface Props {
    active: FilterKind
    onActiveChange: (kind: FilterKind) => void
    schemas: Record<string, TableSchema | undefined>
    groups: Record<FilterKind, ConditionGroup[]>
    onGroupsChange: (kind: FilterKind, groups: ConditionGroup[]) => void
    counts: Visibility['counts']
    busy: boolean
    onApply: () => void
    onReset: () => void
    onSave: () => void
}

export default function FilterPanel({
    active,
    onActiveChange,
    schemas,
    groups,
    onGroupsChange,
    counts,
    busy,
    onApply,
    onReset,
    onSave,
}: Props) {
    const table = FILTER_TABLES[active]
    const schema = schemas[table]
    const fields = schema ? schema.fields : []

    return (
        <section className="mg-filters" aria-label="Condition builders">
            <h2 className="mg-filters__title">Filters (visual only — data is never changed)</h2>

            <div className="mg-tabs" role="tablist" aria-label="Filter target">
                {TABS.map((tab) => (
                    <button
                        key={tab.kind}
                        type="button"
                        role="tab"
                        id={'mg-tab-' + tab.kind}
                        aria-selected={active === tab.kind}
                        aria-controls={'mg-tabpanel-' + tab.kind}
                        className={'mg-tab' + (active === tab.kind ? ' is-active' : '')}
                        onClick={() => onActiveChange(tab.kind)}
                    >
                        {tab.label}
                        <span className="mg-tab__count">
                            {counts[tab.kind].shown}/{counts[tab.kind].total}
                        </span>
                    </button>
                ))}
            </div>

            <div
                className="mg-tabpanel"
                role="tabpanel"
                id={'mg-tabpanel-' + active}
                aria-labelledby={'mg-tab-' + active}
            >
                {schema ? (
                    <ConditionBuilder
                        legend={TABS.filter((tab) => tab.kind === active)[0].label + ' condition'}
                        table={table}
                        fields={fields}
                        groups={groups[active]}
                        onChange={(next) => onGroupsChange(active, next)}
                    />
                ) : (
                    <p className="mg-muted">Loading fields for {table}…</p>
                )}
            </div>

            <dl className="mg-counts">
                {TABS.map((tab) => (
                    <div key={tab.kind} className="mg-counts__item">
                        <dt>{tab.label}</dt>
                        <dd>
                            {counts[tab.kind].shown} shown, {counts[tab.kind].hidden} hidden of{' '}
                            {counts[tab.kind].total}
                        </dd>
                    </div>
                ))}
            </dl>

            <div className="mg-filters__actions">
                <ActionButton label="Apply filters" variant="primary" onPress={onApply} disabled={busy} />
                <ActionButton label="Clear all" onPress={onReset} disabled={busy} />
                <ActionButton
                    label="Save filters to graph"
                    onPress={onSave}
                    disabled={busy}
                    tooltip="Writes the three encoded queries onto the Graph record"
                />
            </div>
        </section>
    )
}
