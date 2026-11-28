import React from 'react'
import ActionButton from './ActionButton'
import type { GraphPayload, Selection } from '../utils/types'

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

interface Detail {
    label: string
    value: string
}

function detailsFor(selection: Selection, data: GraphPayload): { title: string; details: Detail[] } | null {
    if (selection.kind === 'node') {
        const node = data.nodes.filter((candidate) => candidate.sys_id === selection.id)[0]
        if (!node) {
            return null
        }
        const entries = data.entries.filter((entry) => entry.node === node.sys_id)
        return {
            title: node.name || '(unnamed node)',
            details: [
                { label: 'Type', value: node.type_label },
                { label: 'Description', value: node.description },
                { label: 'Tags', value: node.tags_display },
                { label: 'Entries', value: String(entries.length) },
            ],
        }
    }
    if (selection.kind === 'entry') {
        const entry = data.entries.filter((candidate) => candidate.sys_id === selection.id)[0]
        if (!entry) {
            return null
        }
        const parent = data.nodes.filter((node) => node.sys_id === entry.node)[0]
        return {
            title: entry.name || '(unnamed entry)',
            details: [
                { label: 'Type', value: entry.type_label },
                { label: 'Node', value: parent ? parent.name : entry.node },
                { label: 'Order', value: String(entry.order) },
                { label: 'Description', value: entry.description },
                { label: 'Tags', value: entry.tags_display },
            ],
        }
    }
    const link = data.links.filter((candidate) => candidate.sys_id === selection.id)[0]
    if (!link) {
        return null
    }
    const name = (id: string) => {
        const node = data.nodes.filter((candidate) => candidate.sys_id === id)[0]
        return node ? node.name : id
    }
    const entryName = (id: string) => {
        if (!id) {
            return '(node border)'
        }
        const entry = data.entries.filter((candidate) => candidate.sys_id === id)[0]
        return entry ? entry.name : id
    }
    return {
        title: link.name || '(unnamed link)',
        details: [
            { label: 'Type', value: link.type_label },
            { label: 'Source node', value: name(link.source) },
            { label: 'Source anchor', value: entryName(link.source_entry) },
            { label: 'Target node', value: name(link.target) },
            { label: 'Target anchor', value: entryName(link.target_entry) },
            { label: 'Description', value: link.description },
            { label: 'Tags', value: link.tags_display },
        ],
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
                <dl className="mg-details__list">
                    {resolved.details.map((detail) => (
                        <div key={detail.label} className="mg-details__row">
                            <dt>{detail.label}</dt>
                            <dd>{detail.value || '—'}</dd>
                        </div>
                    ))}
                </dl>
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
