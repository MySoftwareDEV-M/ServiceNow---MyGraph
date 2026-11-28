import { UiAction } from '@servicenow/sdk/core'

UiAction({
    $id: Now.ID['d6b563659e5048e1b32252190ce5cf10'],
    table: 'x_894404_mygraph_graph',
    name: 'Open Graph Canvas',
    actionName: 'mygraph_open_canvas',
    form: {
        showButton: true,
        style: 'primary',
    },
    list: {
        showContextMenu: true,
    },
    client: {
        isClient: true,
        onClick: 'mygraphOpenCanvas()',
    },
    messages: [],
    script: `function mygraphOpenCanvas() {
    var graphId = typeof g_form != 'undefined' ? g_form.getUniqueValue() : '';
    if (!graphId) {
        return;
    }
    window.location.href = 'x_894404_mygraph_canvas.do?sysparm_graph=' + encodeURIComponent(graphId);
}`,
    hint: 'Render this graph on the interactive canvas',
    showUpdate: true,
    showInsert: false,
})
