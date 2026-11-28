import React from 'react'
import ActionButton from './ActionButton'
import type { DetailValue, GraphPayload, Selection } from '../utils/types'

interface Props {
    selection: Selection
    data: GraphPayload
    onClose: () => void
}

const TABLES = {
    node: 'x_894404_mygraph_node',
    entry: 'x_894404_mygraph_node_entry',
    link: 'x_894404_mygraph_link',
}

const UNNAMED = {
    node: '(unnamed node)',
    entry: '(unnamed entry)',
    link: '(unnamed link)',
}

/**
 * Title and detail rows for the selected record. The rows come from the
 * server: MyGraphService resolves the fields configured on the graph
 * (detail_fields_node / _entry / _link, falling back to its defaults) into
 * one { field, label, value, type, href } row per field, in order.
 */
function detailsFor(selection: Selection, data: GraphPayload): { title: string; details: DetailValue[] } | null {
    const records: { sys_id: string; name: string; details: DetailValue[] }[] =
        selection.kind === 'node' ? data.nodes : selection.kind === 'entry' ? data.entries : data.links
    const record = records.filter((candidate) => candidate.sys_id === selection.id)[0]
    if (!record) {
        return null
    }
    return {
        title: record.name || UNNAMED[selection.kind],
        details: record.details || [],
    }
}

export default function DetailsPanel({ selection, data, onClose }: Props) {
    const resolved = detailsFor(selection, data)
    const table = TABLES[selection.kind]

    return (
        <aside className="mg-details" aria-label="Selection details">
            <header className="mg-details__header">
                <h2 className="mg-details__title">{resolved ? resolved.title : 'Not available'}</h2>
                <ActionButton label="Close" size="sm" onPress={onClose} />
            </header>
            <p className="mg-details__kind">{selection.kind}</p>
            {resolved ? (
                resolved.details.length ? (
                    <dl className="mg-details__list">
                        {resolved.details.map((detail) => (
                            <div key={detail.field} className="mg-details__row">
                                <dt>{detail.label}</dt>
                                <dd>
                                    {detail.href ? (
                                        <a href={detail.href} target="_blank" rel="noreferrer noopener">
                                            {detail.value}
                                        </a>
                                    ) : (
                                        detail.value || '—'
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                ) : (
                    <p className="mg-muted">No detail fields are configured for this record type.</p>
                )
            ) : (
                <p className="mg-muted">This record is no longer part of the loaded graph.</p>
            )}
            <a
                className="mg-record-link"
                href={'/' + table + '.do?sys_id=' + encodeURIComponent(selection.id)}
                target="_blank"
                rel="noreferrer noopener"
            >
                Open the platform record form
            </a>
        </aside>
    )
}
