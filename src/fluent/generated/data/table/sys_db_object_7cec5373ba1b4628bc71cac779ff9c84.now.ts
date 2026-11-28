import { ListColumn, ReferenceColumn, StringColumn, Table } from '@servicenow/sdk/core'

export const x_894404_mygraph_link = Table({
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
            element: 'source',
        },
        {
            name: 'index2',
            unique: false,
            element: 'source_entry',
        },
        {
            name: 'index3',
            unique: false,
            element: 'target',
        },
        {
            name: 'index4',
            unique: false,
            element: 'target_entry',
        },
        {
            name: 'index5',
            unique: false,
            element: 'type',
        },
    ],
    label: 'Link',
    name: 'x_894404_mygraph_link',
    schema: {
        target_entry: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'clear',
            label: [
                {
                    hint: 'Must be an entry of the node selected in Target.',
                },
            ],
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node_entry',
            referenceQual: "javascript:'node=' + current.getValue('target')",
        }),
        description: StringColumn({
            maxLength: 1000,
        }),
        name: StringColumn({
            maxLength: 160,
        }),
        target: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'delete',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node',
        }),
        source: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'delete',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node',
        }),
        source_entry: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'clear',
            label: [
                {
                    hint: 'Must be an entry of the node selected in Source.',
                },
            ],
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_node_entry',
            referenceQual: "javascript:'node=' + current.getValue('source')",
        }),
        type: ReferenceColumn({
            attributes: {
                edge_encryption_enabled: true,
                encode_utf8: false,
            },
            cascadeRule: 'restrict',
            mandatory: true,
            maxLength: 32,
            referenceTable: 'x_894404_mygraph_link_type',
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
    },
    createAccessControls: true,
})
