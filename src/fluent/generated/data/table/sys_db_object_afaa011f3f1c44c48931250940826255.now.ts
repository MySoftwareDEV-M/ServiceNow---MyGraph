import { ChoiceColumn, GenericColumn, StringColumn, Table } from '@servicenow/sdk/core'

export const x_894404_mygraph_entry_type = Table({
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
            unique: true,
            element: 'name',
        },
    ],
    label: 'Node Entry Type',
    name: 'x_894404_mygraph_entry_type',
    schema: {
        name: StringColumn({
            mandatory: true,
            maxLength: 100,
            unique: true,
        }),
        text_style: ChoiceColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: 'normal',
            choices: {
                normal: {
                    label: 'Normal',
                    sequence: 1,
                },
                bold: {
                    label: 'Bold',
                    sequence: 2,
                },
                italic: {
                    label: 'Italic',
                    sequence: 3,
                },
                bold_italic: {
                    label: 'Bold italic',
                    sequence: 4,
                },
                uppercase: {
                    label: 'Uppercase',
                    sequence: 5,
                },
                bold_uppercase: {
                    label: 'Bold uppercase',
                    sequence: 6,
                },
            },
            dropdown: 'dropdown_without_none',
            maxLength: 40,
        }),
        background_color: GenericColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            columnType: 'color',
            default: '#ffffff',
            maxLength: 40,
        }),
        shape: ChoiceColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: 'rectangle',
            choices: {
                rectangle: {
                    label: 'Rectangle',
                    sequence: 1,
                },
                rounded_rectangle: {
                    label: 'Rounded rectangle',
                    sequence: 2,
                },
                ellipse: {
                    label: 'Ellipse',
                    sequence: 3,
                },
                diamond: {
                    label: 'Diamond',
                    sequence: 4,
                },
                hexagon: {
                    label: 'Hexagon',
                    sequence: 5,
                },
                parallelogram: {
                    label: 'Parallelogram',
                    sequence: 6,
                },
            },
            dropdown: 'dropdown_without_none',
            maxLength: 40,
        }),
    },
    createAccessControls: true,
})
