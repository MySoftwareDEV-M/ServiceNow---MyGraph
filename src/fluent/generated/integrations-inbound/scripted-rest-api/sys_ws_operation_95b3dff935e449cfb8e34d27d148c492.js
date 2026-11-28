/* GET /api/x_894404_mygraph/mygraph/graphs — graph picker data. */
;(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {
    try {
        response.setBody(new MyGraphService().listGraphs())
    } catch (e) {
        response.setStatus(500)
        response.setBody({ error: 'listGraphs failed: ' + e })
    }
})(request, response)
