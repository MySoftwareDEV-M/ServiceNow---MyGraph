import React, { useState } from 'react'
import ActionButton from './ActionButton'
import type { GraphSummary } from '../utils/types'

interface Props {
    graphs: GraphSummary[]
    onPick: (graphId: string, name: string) => void
}

export default function GraphPicker({ graphs, onPick }: Props) {
    const [choice, setChoice] = useState('')

    return (
        <main className="mg-start">
            <h1 className="mg-start__title">MyGraph canvas</h1>
            <p className="mg-muted">
                Open a graph to render its nodes, entries and links. You can also link straight to a canvas with{' '}
                <code>?sysparm_graph=&lt;graph sys_id&gt;</code>.
            </p>

            <div className="mg-start__quick">
                <label className="mg-field">
                    <span className="mg-field__label">Graph</span>
                    <select
                        className="mg-input"
                        value={choice}
                        onChange={(event) => setChoice(event.target.value)}
                    >
                        <option value="">— select a graph —</option>
                        {graphs.map((graph) => (
                            <option key={graph.sys_id} value={graph.sys_id}>
                                {graph.name || graph.sys_id}
                            </option>
                        ))}
                    </select>
                </label>
                <ActionButton
                    label="Open canvas"
                    variant="primary"
                    disabled={!choice}
                    onPress={() => {
                        const picked = graphs.filter((graph) => graph.sys_id === choice)[0]
                        onPick(choice, picked ? picked.name : '')
                    }}
                />
            </div>

            <section className="mg-start__list" aria-label="All graph records">
                <h2 className="mg-start__subtitle">All graphs</h2>
                {graphs.length ? (
                    <ul className="mg-graph-list">
                        {graphs.map((graph) => (
                            <li key={graph.sys_id}>
                                <button
                                    type="button"
                                    className="mg-graph-list__item"
                                    onClick={() => onPick(graph.sys_id, graph.name)}
                                >
                                    <span className="mg-graph-list__name">{graph.name || '(ohne Name)'}</span>
                                    <span className="mg-graph-list__id">{graph.sys_id}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mg-muted">Keine Graph-Datensätze gefunden.</p>
                )}
            </section>
        </main>
    )
}
