/*
 * PUT /api/x_894404_mygraph/mygraph/graph/{graphId}/positions
 * Body: { positions: [{ node, x, y }] } — writes only node_positions.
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
        var result = new MyGraphService().savePositions(graphId, data.positions)
        if (result.error) {
            response.setStatus(400)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'savePositions failed: ' + e })
    }
})(request, response)
