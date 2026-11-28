import { List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_node_entry',
    view: 'sys_ref_list',
    columns: ['name'],
})
