/* GET /api/x_894404_mygraph/mygraph/graph/{graphId} — graph with its saved filters. */
;(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {
    try {
        var graphId = request.pathParams ? request.pathParams.graphId : ''
        var result = new MyGraphService().getGraph(graphId, null)
        if (result.error) {
            response.setStatus(404)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'getGraph failed: ' + e })
    }
})(request, response)
