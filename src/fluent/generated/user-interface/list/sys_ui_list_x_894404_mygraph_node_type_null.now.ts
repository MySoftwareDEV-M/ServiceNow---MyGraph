import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_node_type',
    view: default_view,
    columns: ['name', 'background_color', 'shape', 'text_style'],
})
