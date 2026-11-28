/*
 * GET /api/x_894404_mygraph/mygraph/references/{table}?q=&limit=
 * Typeahead data for reference and tag values in the condition builders.
 */
;(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {
    try {
        var table = request.pathParams ? request.pathParams.table : ''
        var term = ''
        var limit = ''
        if (request.queryParams) {
            if (request.queryParams.q && request.queryParams.q.length) {
                term = request.queryParams.q[0]
            }
            if (request.queryParams.limit && request.queryParams.limit.length) {
                limit = request.queryParams.limit[0]
            }
        }
        var result = new MyGraphService().searchReferences(table, term, limit)
        if (result.error) {
            response.setStatus(400)
        }
        response.setBody(result)
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'searchReferences failed: ' + e })
    }
})(request, response)
