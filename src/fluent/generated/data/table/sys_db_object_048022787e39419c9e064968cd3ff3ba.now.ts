import { ChoiceColumn, StringColumn, Table } from '@servicenow/sdk/core'

export const x_894404_mygraph_link_type = Table({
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
            element: ['provider', 'key'],
        },
    ],
    label: 'Link Type',
    name: 'x_894404_mygraph_link_type',
    schema: {
        target_arrow: ChoiceColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: 'arrow',
            choices: {
                none: {
                    label: 'None',
                    sequence: 1,
                },
                arrow: {
                    label: 'Arrow (filled)',
                    sequence: 2,
                },
                open_arrow: {
                    label: 'Arrow (open)',
                    sequence: 3,
                },
                circle: {
                    label: 'Circle',
                    sequence: 4,
                },
                hollow_circle: {
                    label: 'Circle (hollow)',
                    sequence: 5,
                },
                diamond: {
                    label: 'Diamond',
                    sequence: 6,
                },
                hollow_diamond: {
                    label: 'Diamond (hollow)',
                    sequence: 7,
                },
                bar: {
                    label: 'Bar',
                    sequence: 8,
                },
            },
            dropdown: 'dropdown_without_none',
            label: 'Arrowhead Shape Target End',
            maxLength: 40,
        }),
        name: StringColumn({
            mandatory: true,
            maxLength: 100,
        }),
        source_arrow: ChoiceColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: 'none',
            choices: {
                none: {
                    label: 'None',
                    sequence: 1,
                },
                arrow: {
                    label: 'Arrow (filled)',
                    sequence: 2,
                },
                open_arrow: {
                    label: 'Arrow (open)',
                    sequence: 3,
                },
                circle: {
                    label: 'Circle',
                    sequence: 4,
                },
                hollow_circle: {
                    label: 'Circle (hollow)',
                    sequence: 5,
                },
                diamond: {
                    label: 'Diamond',
                    sequence: 6,
                },
                hollow_diamond: {
                    label: 'Diamond (hollow)',
                    sequence: 7,
                },
                bar: {
                    label: 'Bar',
                    sequence: 8,
                },
            },
            dropdown: 'dropdown_without_none',
            label: 'Arrowhead Shape Source End',
            maxLength: 40,
        }),
        line_style: ChoiceColumn({
            attributes: {
                edge_encryption_enabled: true,
            },
            default: 'solid',
            choices: {
                solid: {
                    label: 'Solid',
                    sequence: 1,
                },
                dashed: {
                    label: 'Dashed',
                    sequence: 2,
                },
                dotted: {
                    label: 'Dotted',
                    sequence: 3,
                },
                dash_dot: {
                    label: 'Dash-dot',
                    sequence: 4,
                },
                double: {
                    label: 'Double',
                    sequence: 5,
                },
            },
            dropdown: 'dropdown_without_none',
            maxLength: 40,
        }),
        provider: StringColumn({
            label: 'Provider',
            hint: 'Extension app that created this type (MyGraphAPI). Empty = created manually.',
            maxLength: 100,
            readOnly: true,
        }),
        key: StringColumn({
            label: 'Key',
            hint: 'Technical key, unique per provider. Manual types use their name.',
            maxLength: 100,
        }),
    },
    createAccessControls: true,
})
