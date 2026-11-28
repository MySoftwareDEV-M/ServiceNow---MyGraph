import React from 'react'
import ActionButton from './ActionButton'
import type { GraphSummary } from '../utils/types'

interface Props {
    graphName: string
    graphId: string
    graphs: GraphSummary[]
    dirty: boolean
    busy: boolean
    filtersOpen: boolean
    onGraphChange: (graphId: string) => void
    onSaveLayout: () => void
    onAutoLayout: () => void
    onToggleFilters: () => void
    onReload: () => void
}

export default function Toolbar({
    graphName,
    graphId,
    graphs,
    dirty,
    busy,
    filtersOpen,
    onGraphChange,
    onSaveLayout,
    onAutoLayout,
    onToggleFilters,
    onReload,
}: Props) {
    return (
        <header className="mg-toolbar">
            <div className="mg-toolbar__identity">
                <h1 className="mg-toolbar__title">{graphName || 'MyGraph canvas'}</h1>
                <span className={'mg-badge' + (dirty ? ' mg-badge--warning' : ' mg-badge--positive')}>
                    {dirty ? 'Unsaved layout' : 'Layout saved'}
                </span>
            </div>

            <div className="mg-toolbar__controls">
                <label className="mg-field">
                    <span className="mg-field__label">Graph</span>
                    <select
                        className="mg-input"
                        value={graphId}
                        onChange={(event) => onGraphChange(event.target.value)}
                    >
                        {graphs.map((graph) => (
                            <option key={graph.sys_id} value={graph.sys_id}>
                                {graph.name || graph.sys_id}
                            </option>
                        ))}
                    </select>
                </label>

                <ActionButton
                    label="Save layout"
                    variant="primary"
                    onPress={onSaveLayout}
                    disabled={busy}
                    tooltip="Writes the current node positions to the Graph record"
                />
                <ActionButton label="Auto-layout" onPress={onAutoLayout} disabled={busy} />
                <ActionButton label={filtersOpen ? 'Hide filters' : 'Show filters'} onPress={onToggleFilters} />
                <ActionButton label="Reload" onPress={onReload} disabled={busy} />
            </div>
        </header>
    )
}
