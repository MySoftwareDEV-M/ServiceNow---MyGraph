/* GET /api/x_894404_mygraph/mygraph/schema/{table} — filterable fields. */
;(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {
    try {
        var table = request.pathParams ? request.pathParams.table : ''
        var result = new MyGraphService().getSchema(table)
        if (result.error) {
            response.setStatus(400)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'getSchema failed: ' + e })
    }
})(request, response)
