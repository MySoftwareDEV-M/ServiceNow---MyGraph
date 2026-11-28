import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['4b9cad2fdd614fc6ac8b9fe2bf26f4d0'],
    name: 'MyGraphService',
    script: Now.include('./sys_script_include_4b9cad2fdd614fc6ac8b9fe2bf26f4d0.server.js'),
    description:
        'Read/write data layer for the MyGraph canvas: schema for the condition builders, graph payload (nodes/entries/links/types/positions/orphans), savePositions, saveFilters, listGraphs. Filters are visual only — it never writes Node/Node Entry/Link records.',
    apiName: 'x_894404_mygraph.MyGraphService',
    clientCallable: false,
    mobileCallable: false,
    active: true,
})
