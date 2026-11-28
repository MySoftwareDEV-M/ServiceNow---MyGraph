import { ListColumn, ReferenceColumn, StringColumn, Table, UrlColumn } from '@servicenow/sdk/core'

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
        url: UrlColumn({
            maxLength: 1024,
        }),
        table: UrlColumn({
            maxLength: 1024,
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
    },
    createAccessControls: true,
})
