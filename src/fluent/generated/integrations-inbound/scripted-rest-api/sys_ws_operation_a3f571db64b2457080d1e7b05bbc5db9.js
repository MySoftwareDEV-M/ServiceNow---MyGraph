/*
 * POST /api/x_894404_mygraph/mygraph/graph/{graphId}/view
 * Body: { filter_nodes, filter_node_entries, filter_links }
 * Applies ad-hoc (unsaved) conditions. Read-only — nothing is persisted.
 */
;(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {
    try {
        var graphId = request.pathParams ? request.pathParams.graphId : ''
        var data = {}
        try {
            data = request.body && request.body.data ? request.body.data : {}
        } catch (parseError) {
            data = {}
        }
        var result = new MyGraphService().getGraph(graphId, data)
        if (result.error) {
            response.setStatus(404)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'getGraph (view) failed: ' + e })
    }
})(request, response)
