import '@servicenow/sdk/global'
import { UiPage } from '@servicenow/sdk/core'
import htmlFile from '../../../../client/index.html'

UiPage({
    $id: Now.ID['b4e801058b93424b8a48b28e6a089f17'],
    endpoint: 'x_894404_mygraph_canvas.do',
    description:
        'MyGraph canvas: renders Nodes with their Node Entries, draws Links as SVG edges, supports drag/keyboard layout, layout persistence and three condition builders (Nodes, Node Entries, Links).',
    category: 'general',
    direct: false,
    html: htmlFile,
    clientScript: '',
    processingScript: '',
})
