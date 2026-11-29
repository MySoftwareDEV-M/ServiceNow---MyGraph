import { ConditionsColumn, FieldListColumn, JsonColumn, StringColumn, Table } from '@servicenow/sdk/core'

export const x_894404_mygraph_graph = Table({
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
    label: 'Graph',
    name: 'x_894404_mygraph_graph',
    schema: {
        filter_node_entries: ConditionsColumn({
            attributes: {
                edge_encryption_enabled: true,
                staticDependent: 'x_894404_mygraph_node_entry',
            },
            label: [
                {
                    hint: 'Visual filter only — entries are additionally hidden when their node is hidden.',
                },
            ],
            maxLength: 4000,
        }),
        filter_nodes: ConditionsColumn({
            attributes: {
                edge_encryption_enabled: true,
                staticDependent: 'x_894404_mygraph_node',
            },
            label: [
                {
                    hint: 'Visual filter only — determines which nodes are drawn.',
                },
            ],
            maxLength: 4000,
        }),
        detail_fields_link: FieldListColumn({
            attributes: {
                edge_encryption_enabled: true,
                is_multi_text: false,
                table: 'x_894404_mygraph_link',
            },
            label: [
                {
                    label: 'Record Information: Link fields',
                    hint: 'Fields of the Link table shown in the canvas Record Information panel, in the configured order. Empty falls back to the default set.',
                },
            ],
            maxLength: 4000,
        }),
        node_positions: JsonColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            label: [
                {
                    hint: 'Structured layout: [{ "node": "<sys_id>", "x": 0, "y": 0 }]',
                },
            ],
            maxLength: 65000,
        }),
        filter_links: ConditionsColumn({
            attributes: {
                edge_encryption_enabled: true,
                staticDependent: 'x_894404_mygraph_link',
            },
            label: [
                {
                    hint: 'Visual filter only — links are additionally hidden when any populated endpoint is hidden.',
                },
            ],
            maxLength: 4000,
        }),
        detail_fields_entry: FieldListColumn({
            attributes: {
                edge_encryption_enabled: true,
                is_multi_text: false,
                table: 'x_894404_mygraph_node_entry',
            },
            label: [
                {
                    label: 'Record Information: Node Entry fields',
                    hint: 'Fields of the Node Entry table shown in the canvas Record Information panel, in the configured order. Empty falls back to the default set.',
                },
            ],
            maxLength: 4000,
        }),
        detail_fields_node: FieldListColumn({
            attributes: {
                edge_encryption_enabled: true,
                is_multi_text: false,
                table: 'x_894404_mygraph_node',
            },
            label: [
                {
                    label: 'Record Information: Node fields',
                    hint: 'Fields of the Node table shown in the canvas Record Information panel, in the configured order. Empty falls back to the default set.',
                },
            ],
            maxLength: 4000,
        }),
        name: StringColumn({
            mandatory: true,
            maxLength: 160,
        }),
    },
    createAccessControls: true,
})
