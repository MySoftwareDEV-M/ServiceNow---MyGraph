import { default_view, Form } from '@servicenow/sdk/core'

Form({
    table: 'x_894404_mygraph_link',
    view: default_view,
    sections: [
        {
            caption: 'Link',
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
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'source',
                            type: 'table_field',
                        },
                        {
                            field: 'source_entry',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'target',
                            type: 'table_field',
                        },
                        {
                            field: 'target_entry',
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
