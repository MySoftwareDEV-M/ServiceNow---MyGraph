import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_graph',
    view: default_view,
    columns: ['name', 'filter_links', 'filter_node_entries', 'filter_nodes', 'node_positions'],
})
