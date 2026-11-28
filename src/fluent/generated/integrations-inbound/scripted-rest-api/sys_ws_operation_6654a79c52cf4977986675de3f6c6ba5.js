/*
 * PUT /api/x_894404_mygraph/mygraph/graph/{graphId}/filters
 * Body: { filter_nodes, filter_node_entries, filter_links } — encoded queries.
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
        var result = new MyGraphService().saveFilters(graphId, data)
        if (result.error) {
            response.setStatus(400)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'saveFilters failed: ' + e })
    }
})(request, response)
