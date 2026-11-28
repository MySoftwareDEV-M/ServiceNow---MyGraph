import { List } from '@servicenow/sdk/core'

List({
    table: 'x_894404_mygraph_entry_type',
    view: 'sys_ref_list',
    columns: ['name'],
})
