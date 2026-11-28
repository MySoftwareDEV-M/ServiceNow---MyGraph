import { IntegerColumn, ListColumn, ReferenceColumn, StringColumn, Table } from '@servicenow/sdk/core'

export const x_894404_mygraph_node_entry = Table({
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
            name: 'index',
            unique: false,
            element: ['node', 'order'],
        },
        {
            name: 'index2',
            unique: false,
            element: 'type',
        },
    ],
    label: 'Node Entry',
    name: 'x_894404_mygraph_node_entry',
    schema: {
        description: StringColumn({
            maxLength: 1000,
        }),
        name: StringColumn({
            maxLength: 160,
        }),
        node: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'delete',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node',
        }),
        type: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'restrict',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_entry_type',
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
        order: IntegerColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: '100',
            maxLength: 30,
        }),
    },
    createAccessControls: true,
})
