import React, { useCallback, useEffect, useState } from 'react'
import { Alert } from '@servicenow/react-components/Alert'
import ActionButton from './components/ActionButton'
import DetailsPanel from './components/DetailsPanel'
import FilterPanel from './components/FilterPanel'
import GraphCanvas from './components/GraphCanvas'
import GraphPicker from './components/GraphPicker'
import Toolbar from './components/Toolbar'
import useGraphState from './hooks/useGraphState'
import { listGraphs } from './services/graphService'
import { isFilterKind } from './utils/filters'
import type { FilterKind } from './utils/filters'
import type { GraphSummary, Selection, SelectionKind } from './utils/types'
import './app.css'
import './canvas.css'
import './filters.css'

interface ViewState {
    graphId: string
    filtersOpen: boolean
    filterTab: FilterKind
    selection: Selection | null
}

function readUrl(): ViewState {
    const params = new URLSearchParams(window.location.search)
    const tab = params.get('filter')
    const select = String(params.get('select') || '')
    const separator = select.indexOf(':')
    let selection: Selection | null = null
    if (separator > 0) {
        const kind = select.slice(0, separator)
        const id = select.slice(separator + 1)
        if (id && (kind === 'node' || kind === 'entry' || kind === 'link')) {
            selection = { kind: kind as SelectionKind, id: id }
        }
    }
    return {
        graphId: params.get('sysparm_graph') || '',
        filtersOpen: params.get('view') === 'filters',
        filterTab: isFilterKind(tab) ? tab : 'nodes',
        selection: selection,
    }
}

function setTitle(path: string, title: string) {
    if (window.self !== window.top) {
        const custom = (window as any).CustomEvent
        if (custom && typeof custom.fireTop === 'function') {
            custom.fireTop('magellanNavigator.permalink.set', { relativePath: path, title: title })
        }
    }
    document.title = title
}

export default function App() {
    const [view, setView] = useState<ViewState>(readUrl)
    const [graphs, setGraphs] = useState<GraphSummary[]>([])
    const state = useGraphState(view.graphId || null)
    const graphName = state.data && state.data.graph ? state.data.graph.name : ''

    useEffect(() => {
        listGraphs()
            .then(setGraphs)
            .catch(() => setGraphs([]))
    }, [])

    useEffect(() => {
        const onPopState = () => setView(readUrl())
        window.addEventListener('popstate', onPopState)
        return () => window.removeEventListener('popstate', onPopState)
    }, [])

    useEffect(() => {
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            if (state.dirty) {
                event.preventDefault()
                event.returnValue = ''
            }
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
    }, [state.dirty])

    useEffect(() => {
        if (graphName) {
            setTitle(window.location.pathname + window.location.search, 'MyGraph canvas – ' + graphName)
        }
    }, [graphName])

    const navigate = useCallback(
        (next: Partial<ViewState>) => {
            const merged: ViewState = { ...view, ...next }
            const params = new URLSearchParams()
            if (merged.graphId) {
                params.set('sysparm_graph', merged.graphId)
            }
            params.set('view', merged.filtersOpen ? 'filters' : 'canvas')
            params.set('filter', merged.filterTab)
            if (merged.selection) {
                params.set('select', merged.selection.kind + ':' + merged.selection.id)
            }
            const path = window.location.pathname + '?' + params.toString()
            window.history.pushState({}, '', path)
            setTitle(path, 'MyGraph canvas' + (graphName ? ' – ' + graphName : ''))
            setView(merged)
        },
        [view, graphName],
    )

    if (!view.graphId) {
        return (
            <GraphPicker
                graphs={graphs}
                onPick={(graphId) => navigate({ graphId: graphId, selection: null })}
            />
        )
    }

    const data = state.data
    const orphans = data ? data.orphanPositions.length : 0

    return (
        <div className="mg-app">
            <Toolbar
                graphName={graphName}
                graphId={view.graphId}
                graphs={graphs}
                dirty={state.dirty}
                busy={state.busy || state.loading}
                filtersOpen={view.filtersOpen}
                onGraphChange={(graphId) => navigate({ graphId: graphId, selection: null })}
                onSaveLayout={state.saveLayout}
                onAutoLayout={state.runAutoLayout}
                onToggleFilters={() => navigate({ filtersOpen: !view.filtersOpen })}
                onReload={state.reload}
            />

            <div className="mg-messages" role="status" aria-live="polite">
                {state.error ? <Alert status="critical" content={state.error} /> : null}
                {data && data.positionsError ? <Alert status="critical" content={data.positionsError} /> : null}
                {orphans ? (
                    <div className="mg-messages__row">
                        <Alert
                            status="warning"
                            content={
                                'Es gibt verwaiste Nodes: ' +
                                orphans +
                                ' gespeicherte Position(en) zeigen auf Nodes, die es nicht mehr gibt. Sie werden beim' +
                                ' nächsten Speichern des Layouts entfernt.'
                            }
                        />
                        <ActionButton
                            label="Verwaiste Positionen jetzt entfernen"
                            onPress={state.saveLayout}
                            disabled={state.busy}
                        />
                    </div>
                ) : null}
                {state.autoPlaced ? (
                    <Alert
                        status="info"
                        content={
                            state.autoPlaced +
                            ' node(s) use an auto-layout start position. Save the layout to keep them.'
                        }
                    />
                ) : null}
                {state.status ? <Alert status="info" content={state.status} /> : null}
            </div>

            <div className={'mg-layout' + (view.filtersOpen ? ' is-filters-open' : '')}>
                <main className="mg-main" aria-label={'Canvas for ' + (graphName || 'graph')}>
                    {state.loading ? <p className="mg-muted">Loading graph…</p> : null}
                    {!state.loading && data && state.visibility ? (
                        <GraphCanvas
                            data={data}
                            visibility={state.visibility}
                            positions={state.positions}
                            selected={view.selection}
                            onSelect={(selection) => navigate({ selection: selection })}
                            onSetPosition={state.setPosition}
                            onNudge={state.nudge}
                        />
                    ) : null}
                    {!state.loading && !data ? <p className="mg-muted">No graph loaded.</p> : null}
                </main>

                {view.filtersOpen && state.visibility ? (
                    <FilterPanel
                        active={view.filterTab}
                        onActiveChange={(kind) => navigate({ filterTab: kind })}
                        schemas={state.schemas}
                        groups={state.builders}
                        onGroupsChange={(kind, groups) =>
                            state.setBuilders((previous: any) => ({ ...previous, [kind]: groups }))
                        }
                        counts={state.visibility.counts}
                        busy={state.busy}
                        onApply={state.applyFilters}
                        onReset={state.clearFilters}
                        onSave={state.persistFilters}
                    />
                ) : null}

                {view.selection && data ? (
                    <DetailsPanel
                        selection={view.selection}
                        data={data}
                        onClose={() => navigate({ selection: null })}
                    />
                ) : null}
            </div>
        </div>
    )
}
