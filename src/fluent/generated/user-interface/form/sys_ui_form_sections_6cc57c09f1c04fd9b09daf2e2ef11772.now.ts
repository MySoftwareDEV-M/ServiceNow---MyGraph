import { default_view, Form } from '@servicenow/sdk/core'

Form({
    table: 'x_894404_mygraph_link_type',
    view: default_view,
    sections: [
        {
            caption: 'Link Type',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'source_arrow',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'line_style',
                            type: 'table_field',
                        },
                        {
                            field: 'target_arrow',
                            type: 'table_field',
                        },
                    ],
                },
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'key',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'provider',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
