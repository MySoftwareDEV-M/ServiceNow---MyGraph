import { BusinessRule, ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['mygraph_type_rules'],
    name: 'MyGraphTypeRules',
    script: Now.include('./MyGraphTypeRules.server.js'),
    description:
        'Keeps the key of Node / Node Entry / Link types consistent: manual types use their name as key, and provider + key must be unique.',
    apiName: 'x_894404_mygraph.MyGraphTypeRules',
    accessibleFrom: 'package_private',
    active: true,
})

BusinessRule({
    $id: Now.ID['mygraph_type_key_node'],
    name: 'MyGraph: type key',
    table: 'x_894404_mygraph_node_type',
    when: 'before',
    action: ['insert', 'update'],
    order: 100,
    active: true,
    description: 'Fills the key of manual types from the name and enforces unique provider + key.',
    script: Now.include('./type-key.br.js'),
})

BusinessRule({
    $id: Now.ID['mygraph_type_key_entry'],
    name: 'MyGraph: type key',
    table: 'x_894404_mygraph_entry_type',
    when: 'before',
    action: ['insert', 'update'],
    order: 100,
    active: true,
    description: 'Fills the key of manual types from the name and enforces unique provider + key.',
    script: Now.include('./type-key.br.js'),
})

BusinessRule({
    $id: Now.ID['mygraph_type_key_link'],
    name: 'MyGraph: type key',
    table: 'x_894404_mygraph_link_type',
    when: 'before',
    action: ['insert', 'update'],
    order: 100,
    active: true,
    description: 'Fills the key of manual types from the name and enforces unique provider + key.',
    script: Now.include('./type-key.br.js'),
})
