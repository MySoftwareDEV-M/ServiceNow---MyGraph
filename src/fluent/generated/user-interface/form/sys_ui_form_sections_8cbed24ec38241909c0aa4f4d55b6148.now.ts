import { default_view, Form } from '@servicenow/sdk/core'

Form({
    table: 'x_894404_mygraph_graph',
    view: default_view,
    sections: [
        {
            caption: 'Graph',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'filter_nodes',
                            type: 'table_field',
                        },
                        {
                            field: 'filter_node_entries',
                            type: 'table_field',
                        },
                        {
                            field: 'filter_links',
                            type: 'table_field',
                        },
                        {
                            field: 'node_positions',
                            type: 'table_field',
                        },
                        {
                            field: 'detail_fields_node',
                            type: 'table_field',
                        },
                        {
                            field: 'detail_fields_entry',
                            type: 'table_field',
                        },
                        {
                            field: 'detail_fields_link',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
