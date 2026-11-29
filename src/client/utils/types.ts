/**
 * Shared client types for the MyGraph UI page.
 *
 * Reconstructed after the Fluent transform: the original file only held type
 * declarations, which do not survive in the compiled bundle or source map.
 * Shapes mirror what MyGraphService (Script Include) returns via the
 * /api/x_894404_mygraph/mygraph Scripted REST API.
 */

/* ------------------------------------------------------------------ *
 * Graph list / selection
 * ------------------------------------------------------------------ */

export interface GraphSummary {
    sys_id: string
    name: string
}

export type SelectionKind = 'node' | 'entry' | 'link'

export interface Selection {
    kind: SelectionKind
    id: string
}

/* ------------------------------------------------------------------ *
 * Filters and positions
 * ------------------------------------------------------------------ */

/** Encoded queries stored on the graph record. */
export interface FilterSet {
    filter_nodes: string
    filter_node_entries: string
    filter_links: string
}

export interface Position {
    /** sys_id of the node */
    node: string
    x: number
    y: number
}

/* ------------------------------------------------------------------ *
 * Schema (GET /schema/{table})
 * ------------------------------------------------------------------ */

export interface ChoiceOption {
    value: string
    label: string
}

export interface SchemaField {
    name: string
    label: string
    /** Dictionary internal_type, e.g. string, integer, reference, glide_list */
    type: string
    /** Referenced table name, '' when not a reference */
    reference: string
    choices: ChoiceOption[]
}

export interface TableSchema {
    table: string
    fields: SchemaField[]
    error?: string
}

/* ------------------------------------------------------------------ *
 * Records
 * ------------------------------------------------------------------ */

/** Field metadata for a configured detail field (supports dot-walk paths). */
export interface DetailField {
    name: string
    label: string
    type: string
    reference: string
}

/** One configured detail value of a record. `href` is '' unless a safe URL. */
export interface DetailValue {
    field: string
    label: string
    value: string
    type: string
    href: string
}

interface BaseRecord {
    sys_id: string
    name: string
    description: string
    /** sys_id of the type record */
    type: string
    type_label: string
    tags: string
    tags_display: string
    /** Table of the original record (set by MyGraphAPI), '' for manual records */
    source_table: string
    /** sys_id of the original record (set by MyGraphAPI), '' for manual records */
    source_id: string
    details: DetailValue[]
}

export interface NodeRecord extends BaseRecord {}

export interface EntryRecord extends BaseRecord {
    /** sys_id of the parent node */
    node: string
    order: number
}

export interface LinkRecord extends BaseRecord {
    source: string
    /** sys_id of the source entry, '' = node border */
    source_entry: string
    target: string
    /** sys_id of the target entry, '' = node border */
    target_entry: string
}

/** Visual style shared by node types and entry types. */
export interface StyleType {
    sys_id: string
    name: string
    background_color: string
    shape: string
    text_style: string
}

export type NodeTypeRecord = StyleType
export type EntryTypeRecord = StyleType

export interface LinkTypeRecord {
    sys_id: string
    name: string
    line_style: string
    source_arrow: string
    target_arrow: string
}

/* ------------------------------------------------------------------ *
 * Graph payload (GET /graph/{id}, POST /graph/{id}/view)
 * ------------------------------------------------------------------ */

export interface GraphRecord extends FilterSet {
    sys_id: string
    name: string
    node_positions: string
    detail_fields_node: string
    detail_fields_entry: string
    detail_fields_link: string
}

export interface Totals {
    nodes: number
    entries: number
    links: number
}

export interface GraphPayload {
    graph: GraphRecord | null
    appliedFilters?: FilterSet
    nodes: NodeRecord[]
    entries: EntryRecord[]
    links: LinkRecord[]
    nodeTypes: NodeTypeRecord[]
    entryTypes: EntryTypeRecord[]
    linkTypes: LinkTypeRecord[]
    positions: Position[]
    orphanPositions: Position[]
    positionsError: string
    totals?: Totals
    messages: string[]
    detailFields: { node: DetailField[]; entry: DetailField[]; link: DetailField[] }
    error?: string
}

/* ------------------------------------------------------------------ *
 * Canvas geometry (measured in the browser)
 * ------------------------------------------------------------------ */

export interface RowGeometry {
    top: number
    height: number
}

export interface NodeGeometry {
    w: number
    h: number
    /** Measured entry rows keyed by entry sys_id */
    rows: Record<string, RowGeometry>
}
