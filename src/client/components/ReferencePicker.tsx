import React, { useEffect, useMemo, useState } from 'react'
import { searchReferences } from '../services/graphService'

interface Props {
    table: string
    multi: boolean
    value: string
    label: string
    onChange: (value: string) => void
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
            <path
                d="M3.5 3.5 L12.5 12.5 M12.5 3.5 L3.5 12.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
            />
        </svg>
    )
}

/** Typeahead over real records — used for reference and tag (`label`) fields. */
export default function ReferencePicker({ table, multi, value, label, onChange }: Props) {
    const [term, setTerm] = useState('')
    const [open, setOpen] = useState(false)
    const [busy, setBusy] = useState(false)
    const [options, setOptions] = useState<{ sys_id: string; display: string }[]>([])
    const [names, setNames] = useState<Record<string, string>>({})

    const selected = useMemo(
        () =>
            String(value || '')
                .split(',')
                .map((part) => part.trim())
                .filter((part) => part.length > 0),
        [value],
    )

    useEffect(() => {
        if (!open) {
            return undefined
        }
        let cancelled = false
        setBusy(true)
        const handle = window.setTimeout(() => {
            searchReferences(table, term)
                .then((result) => {
                    if (cancelled) {
                        return
                    }
                    setOptions(result.records || [])
                    setNames((previous) => {
                        const next: Record<string, string> = { ...previous }
                        ;(result.records || []).forEach((record) => {
                            next[record.sys_id] = record.display
                        })
                        return next
                    })
                    setBusy(false)
                })
                .catch(() => {
                    if (!cancelled) {
                        setOptions([])
                        setBusy(false)
                    }
                })
        }, 220)
        return () => {
            cancelled = true
            window.clearTimeout(handle)
        }
    }, [table, term, open])

    const pick = (record: { sys_id: string; display: string }) => {
        if (multi) {
            if (selected.indexOf(record.sys_id) === -1) {
                onChange(selected.concat([record.sys_id]).join(','))
            }
        } else {
            onChange(record.sys_id)
            setOpen(false)
        }
        setTerm('')
    }

    const remove = (id: string) => {
        onChange(selected.filter((entry) => entry !== id).join(','))
    }

    return (
        <div className="mg-picker">
            {selected.length ? (
                <ul className="mg-chips">
                    {selected.map((id) => (
                        <li key={id} className="mg-chip">
                            <span className="mg-chip__text">{names[id] || id}</span>
                            <button
                                type="button"
                                className="mg-chip__remove"
                                aria-label={'Remove ' + (names[id] || id)}
                                onClick={() => remove(id)}
                            >
                                <CloseIcon />
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}
            <input
                className="mg-input"
                type="search"
                aria-label={label}
                placeholder={'Search ' + table}
                value={term}
                onFocus={() => setOpen(true)}
                onChange={(event) => {
                    setTerm(event.target.value)
                    setOpen(true)
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        setOpen(false)
                    }
                }}
            />
            {open ? (
                <div className="mg-picker__results">
                    <p className="mg-picker__status" aria-live="polite">
                        {busy ? 'Searching…' : options.length + ' match(es)'}
                    </p>
                    <ul className="mg-picker__list">
                        {options.map((record) => (
                            <li key={record.sys_id}>
                                <button type="button" className="mg-picker__option" onClick={() => pick(record)}>
                                    {record.display}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <button type="button" className="mg-link-button" onClick={() => setOpen(false)}>
                        Close result list
                    </button>
                </div>
            ) : null}
        </div>
    )
}
