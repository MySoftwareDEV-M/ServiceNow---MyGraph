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
                        {
                            field: 'url',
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
    ],
})
