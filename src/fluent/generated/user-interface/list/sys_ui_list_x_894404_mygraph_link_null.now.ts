import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_link',
    view: default_view,
    columns: ['name', 'description', 'source', 'source_entry', 'tags', 'target', 'target_entry', 'type'],
})
