import { default_view, List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_link_type',
    view: default_view,
    columns: ['name', 'line_style', 'source_arrow', 'target_arrow'],
})
