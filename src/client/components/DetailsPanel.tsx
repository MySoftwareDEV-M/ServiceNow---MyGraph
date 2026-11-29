import React, { useEffect, useState } from 'react'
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

/** Copy text to the clipboard, with a fallback for browsers without the async API. */
async function copyText(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch (clipboardError) {
        // fall through to the legacy path
    }
    try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(area)
        return ok
    } catch (legacyError) {
        return false
    }
}

/**
 * URL detail value: a short "Link" that opens the URL in a new tab (full URL
 * as tooltip) plus a button that copies the URL to the clipboard.
 */
function UrlValue({ href, label }: { href: string; label: string }) {
    const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

    useEffect(() => {
        if (copyState === 'idle') {
            return
        }
        const timer = window.setTimeout(() => setCopyState('idle'), 2000)
        return () => window.clearTimeout(timer)
    }, [copyState])

    const copy = async () => {
        setCopyState((await copyText(href)) ? 'copied' : 'failed')
    }

    return (
        <span className="mg-url">
            <a
                className="mg-url__link"
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                title={href}
                aria-label={label + ': ' + href + ' (opens in a new tab)'}
            >
                Link
            </a>
            <ActionButton
                label={copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy URL'}
                variant="tertiary"
                size="sm"
                tooltip={href}
                onPress={copy}
            />
        </span>
    )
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
function detailsFor(
    selection: Selection,
    data: GraphPayload,
): { title: string; details: DetailValue[]; originHref: string } | null {
    const records: { sys_id: string; name: string; details: DetailValue[]; source_table: string; source_id: string }[] =
        selection.kind === 'node' ? data.nodes : selection.kind === 'entry' ? data.entries : data.links
    const record = records.filter((candidate) => candidate.sys_id === selection.id)[0]
    if (!record) {
        return null
    }
    return {
        title: record.name || UNNAMED[selection.kind],
        details: record.details || [],
        originHref: originHref(record.source_table, record.source_id),
    }
}

/** Form link of the original record an extension app created this record from, '' when there is none. */
function originHref(table: string, id: string): string {
    if (!table || !id || !/^[a-z0-9_]+$/.test(table) || !/^[A-Za-z0-9_]+$/.test(id)) {
        return ''
    }
    return '/' + table + '.do?sys_id=' + encodeURIComponent(id)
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
                                        <UrlValue href={detail.href} label={detail.label} />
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
            {resolved && resolved.originHref ? (
                <a className="mg-record-link" href={resolved.originHref} target="_blank" rel="noreferrer noopener">
                    Open the original record
                </a>
            ) : null}
        </aside>
    )
}
