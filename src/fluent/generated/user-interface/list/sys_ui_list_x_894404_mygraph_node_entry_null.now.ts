import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_node_entry',
    view: default_view,
    columns: ['name', 'description', 'node', 'order', 'tags', 'type'],
})
