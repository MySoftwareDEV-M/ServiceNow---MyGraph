import { default_view, Form } from '@servicenow/sdk/core'

Form({
    table: 'x_894404_mygraph_entry_type',
    view: default_view,
    sections: [
        {
            caption: 'Node Entry Type',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'shape',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'background_color',
                            type: 'table_field',
                        },
                        {
                            field: 'text_style',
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
