import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['mygraph_api'],
    name: 'MyGraphAPI',
    script: Now.include('./MyGraphAPI.server.js'),
    description:
        'Public API for extension apps: ensure types, upsert nodes / entries / links by source record, full sync runs with stale cleanup, removal. Requires the role x_894404_mygraph.integration. See docs/MYGRAPH_EXTENSION_API.md.',
    apiName: 'x_894404_mygraph.MyGraphAPI',
    accessibleFrom: 'public',
    callerAccess: 'tracking',
    clientCallable: false,
    active: true,
})
