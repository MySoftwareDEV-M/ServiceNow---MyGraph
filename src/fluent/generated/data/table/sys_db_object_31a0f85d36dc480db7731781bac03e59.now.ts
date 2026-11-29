import { DateTimeColumn, ListColumn, ReferenceColumn, StringColumn, Table, TableNameColumn } from '@servicenow/sdk/core'

export const x_894404_mygraph_node = Table({
    actions: {
        read: true,
        update: false,
        delete: false,
        create: false,
    },
    allowClientScripts: false,
    allowConfiguration: false,
    allowNewFields: false,
    allowUiActions: false,
    allowWebServiceAccess: true,
    attributes: {
        enforce_dot_walk_cross_scope_access: true,
    },
    audit: true,
    display: 'name',
    index: [
        {
            name: 'index_origin',
            unique: false,
            element: ['provider', 'source_table', 'source_id'],
        },
        {
            name: 'index',
            unique: false,
            element: 'type',
        },
    ],
    label: 'Node',
    name: 'x_894404_mygraph_node',
    schema: {
        name: StringColumn({
            maxLength: 160,
        }),
        tags: ListColumn({
            attributes: {
                edge_encryption_enabled: true,
                no_sort: true,
                slushbucket_ref_no_expand: true,
            },
            maxLength: 1024,
            referenceTable: 'label',
        }),
        description: StringColumn({
            maxLength: 1000,
        }),
        type: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'restrict',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node_type',
        }),
        provider: StringColumn({
            label: 'Provider',
            hint: 'Extension app that created this record (MyGraphAPI). Empty = created manually.',
            maxLength: 100,
            readOnly: true,
        }),
        source_table: TableNameColumn({
            label: 'Source table',
            hint: 'Table of the original record this record represents.',
            readOnly: true,
        }),
        source_id: StringColumn({
            label: 'Source ID',
            hint: 'sys_id of the original record this record represents.',
            maxLength: 32,
            readOnly: true,
        }),
        last_synced: DateTimeColumn({
            label: 'Last synced',
            hint: 'Start of the last MyGraphAPI sync run that touched this record.',
            readOnly: true,
        }),
        sync_run: StringColumn({
            label: 'Sync run',
            hint: 'ID of the last MyGraphAPI sync run that touched this record.',
            maxLength: 32,
            readOnly: true,
        }),
    },
    createAccessControls: true,
})
