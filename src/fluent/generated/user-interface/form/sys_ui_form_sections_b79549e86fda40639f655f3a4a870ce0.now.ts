import { default_view, Form } from '@servicenow/sdk/core'

Form({
    table: 'x_894404_mygraph_node',
    view: default_view,
    sections: [
        {
            caption: 'Node',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'type',
                            type: 'table_field',
                        },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'tags',
                            type: 'table_field',
                        },
                        {
                            field: 'description',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
        {
            caption: 'Entries',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            type: 'list',
                            listType: '12M',
                            listRef: 'x_894404_mygraph_node_entry.node',
                        },
                    ],
                },
            ],
        },
        {
            caption: 'Origin',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'provider',
                            type: 'table_field',
                        },
                        {
                            field: 'last_synced',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'source_table',
                            type: 'table_field',
                        },
                        {
                            field: 'source_id',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
