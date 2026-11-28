import { List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_node_type',
    view: 'sys_ref_list',
    columns: ['name'],
})
