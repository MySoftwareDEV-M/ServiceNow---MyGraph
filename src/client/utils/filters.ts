import { serialize } from './query'
import type { ConditionGroup } from './query'
import type { FilterSet } from './types'

export type FilterKind = 'nodes' | 'entries' | 'links'

export const FILTER_KINDS: FilterKind[] = ['nodes', 'entries', 'links']

export const FILTER_TABLES: Record<FilterKind, string> = {
    nodes: 'x_894404_mygraph_node',
    entries: 'x_894404_mygraph_node_entry',
    links: 'x_894404_mygraph_link',
}

export const FILTER_LABELS: Record<FilterKind, string> = {
    nodes: 'Nodes',
    entries: 'Node Entries',
    links: 'Links',
}

export const FILTER_FIELDS: Record<FilterKind, keyof FilterSet> = {
    nodes: 'filter_nodes',
    entries: 'filter_node_entries',
    links: 'filter_links',
}

export const EMPTY_FILTERS: FilterSet = {
    filter_nodes: '',
    filter_node_entries: '',
    filter_links: '',
}

export function encodeBuilders(builders: Record<FilterKind, ConditionGroup[]>): FilterSet {
    return {
        filter_nodes: serialize(builders.nodes),
        filter_node_entries: serialize(builders.entries),
        filter_links: serialize(builders.links),
    }
}

export function isFilterKind(value: string | null): value is FilterKind {
    return value === 'nodes' || value === 'entries' || value === 'links'
}
