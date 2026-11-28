import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_node',
    view: default_view,
    columns: ['name', 'description', 'tags', 'type'],
})
