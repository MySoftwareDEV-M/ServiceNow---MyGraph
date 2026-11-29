/**
 * MyGraphService — server data layer for the MyGraph canvas.
 *
 * Read side: schema for the condition builders, and one call that returns
 * everything the canvas needs (graph record, nodes, entries, links, type
 * styling, positions, orphan positions).
 *
 * Write side: node positions and the three saved filter conditions on the
 * Graph record. Nothing in here ever inserts, updates or deletes a Node,
 * Node Entry or Link record — the filters are visual only.
 */
var MyGraphService = Class.create()

MyGraphService.prototype = {
    GRAPH: 'x_894404_mygraph_graph',
    NODE: 'x_894404_mygraph_node',
    ENTRY: 'x_894404_mygraph_node_entry',
    LINK: 'x_894404_mygraph_link',
    NODE_TYPE: 'x_894404_mygraph_node_type',
    ENTRY_TYPE: 'x_894404_mygraph_entry_type',
    LINK_TYPE: 'x_894404_mygraph_link_type',

    /** Graph field holding the Record Information field list per selection kind. */
    DETAIL_CONFIG: {
        node: 'detail_fields_node',
        entry: 'detail_fields_entry',
        link: 'detail_fields_link',
    },

    /** Used when the Graph record has no field list configured for a kind. */
    DEFAULT_DETAIL_FIELDS: {
        node: ['type', 'description', 'tags'],
        entry: ['node', 'order', 'type', 'description', 'tags'],
        link: ['type', 'source', 'source_entry', 'target', 'target_entry', 'description', 'tags'],
    },

    initialize: function () {
        this.FILTERABLE = [this.NODE, this.ENTRY, this.LINK]
        this.TYPE_TABLE_NAMES = [this.NODE_TYPE, this.ENTRY_TYPE, this.LINK_TYPE]
        // table.element -> { label, type, reference } | null
        this._metaCache = {}
        // Tables a reference/tag picker is allowed to search.
        this.REFERENCEABLE = [
            'label',
            this.NODE,
            this.ENTRY,
            this.LINK,
            this.NODE_TYPE,
            this.ENTRY_TYPE,
            this.LINK_TYPE,
            'sys_user',
        ]
    },

    /* ------------------------------------------------------------------ *
     * 5. listGraphs
     * ------------------------------------------------------------------ */
    listGraphs: function () {
        var graphs = []
        var gr = new GlideRecord(this.GRAPH)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            graphs.push({ sys_id: gr.getUniqueValue(), name: gr.getValue('name') || '' })
        }
        return graphs
    },

    /* ------------------------------------------------------------------ *
     * 1. getSchema
     * ------------------------------------------------------------------ */
    getSchema: function (table) {
        if (this.FILTERABLE.indexOf(String(table)) === -1) {
            return { error: 'Not a filterable table: ' + table, table: String(table), fields: [] }
        }

        var fields = []
        var seen = {}

        var gr = new GlideRecord('sys_dictionary')
        gr.addQuery('name', table)
        gr.addNotNullQuery('element')
        gr.addQuery('active', true)
        gr.query()
        while (gr.next()) {
            var element = gr.getValue('element')
            if (!element || seen[element]) {
                continue
            }
            seen[element] = true
            fields.push({
                name: element,
                label: gr.getValue('column_label') || element,
                type: gr.getValue('internal_type') || 'string',
                reference: gr.getValue('reference') || '',
                choices: this._getChoices(table, element),
            })
        }

        // Tags must always be filterable, even if the dictionary row is missing.
        if (!seen['tags']) {
            fields.push({ name: 'tags', label: 'Tags', type: 'glide_list', reference: 'label', choices: [] })
        }
        // The platform tag field is virtual — it has no dictionary row on the table.
        if (!seen['sys_tags']) {
            fields.push({
                name: 'sys_tags',
                label: 'Tags (platform)',
                type: 'glide_list',
                reference: 'label',
                choices: [],
            })
        }

        fields.sort(function (a, b) {
            return String(a.label).toLowerCase() < String(b.label).toLowerCase() ? -1 : 1
        })

        return { table: String(table), fields: fields }
    },

    _getChoices: function (table, element) {
        var choices = []
        var seen = {}
        var gr = new GlideRecord('sys_choice')
        gr.addQuery('name', table)
        gr.addQuery('element', element)
        gr.orderBy('sequence')
        gr.query()
        while (gr.next()) {
            if (gr.getValue('inactive') == '1') {
                continue
            }
            var language = gr.getValue('language')
            if (language && language != 'en') {
                continue
            }
            var value = gr.getValue('value')
            if (value === null || typeof value == 'undefined' || seen[value]) {
                continue
            }
            seen[value] = true
            choices.push({ value: value, label: gr.getValue('label') || value })
        }
        return choices
    },

    /* ------------------------------------------------------------------ *
     * 2. getGraph
     * ------------------------------------------------------------------ */
    getGraph: function (graphId, overrideFilters) {
        var out = {
            graph: null,
            nodes: [],
            entries: [],
            links: [],
            nodeTypes: [],
            entryTypes: [],
            linkTypes: [],
            positions: [],
            orphanPositions: [],
            positionsError: '',
            totals: { nodes: 0, entries: 0, links: 0 },
            messages: [],
            detailFields: { node: [], entry: [], link: [] },
        }

        var g = new GlideRecord(this.GRAPH)
        if (!graphId || !g.get(String(graphId))) {
            out.error = 'Graph not found: ' + graphId
            return out
        }

        var savedNodes = g.getValue('filter_nodes') || ''
        var savedEntries = g.getValue('filter_node_entries') || ''
        var savedLinks = g.getValue('filter_links') || ''
        var rawPositions = g.getValue('node_positions') || ''

        var fNodes = this._override(overrideFilters, 'filter_nodes', savedNodes)
        var fEntries = this._override(overrideFilters, 'filter_node_entries', savedEntries)
        var fLinks = this._override(overrideFilters, 'filter_links', savedLinks)

        out.graph = {
            sys_id: g.getUniqueValue(),
            name: g.getValue('name') || '',
            filter_nodes: savedNodes,
            filter_node_entries: savedEntries,
            filter_links: savedLinks,
            node_positions: rawPositions,
            detail_fields_node: g.getValue(this.DETAIL_CONFIG.node) || '',
            detail_fields_entry: g.getValue(this.DETAIL_CONFIG.entry) || '',
            detail_fields_link: g.getValue(this.DETAIL_CONFIG.link) || '',
        }
        out.appliedFilters = { filter_nodes: fNodes, filter_node_entries: fEntries, filter_links: fLinks }

        out.detailFields = {
            node: this._detailFields(this.NODE, out.graph.detail_fields_node, this.DEFAULT_DETAIL_FIELDS.node),
            entry: this._detailFields(this.ENTRY, out.graph.detail_fields_entry, this.DEFAULT_DETAIL_FIELDS.entry),
            link: this._detailFields(this.LINK, out.graph.detail_fields_link, this.DEFAULT_DETAIL_FIELDS.link),
        }

        out.nodes = this._queryNodes(fNodes, out.detailFields.node)
        out.entries = this._queryEntries(fEntries, out.detailFields.entry)
        out.links = this._queryLinks(fLinks, out.detailFields.link)
        out.nodeTypes = this._queryNodeTypes()
        out.entryTypes = this._queryEntryTypes()
        out.linkTypes = this._queryLinkTypes()
        out.totals = this._totals()

        var parsed = this._parsePositions(rawPositions, this._existingNodeIds())
        out.positions = parsed.positions
        out.orphanPositions = parsed.orphans
        if (parsed.error) {
            out.positionsError = parsed.error
            out.messages.push(parsed.error)
        }
        if (parsed.orphans.length) {
            out.messages.push('Es gibt verwaiste Nodes: ' + parsed.orphans.length)
        }

        return out
    },

    _override: function (overrides, key, fallback) {
        if (overrides && typeof overrides == 'object' && typeof overrides[key] != 'undefined' && overrides[key] !== null) {
            return String(overrides[key])
        }
        return fallback || ''
    },

    /** An empty condition means "no filter" — never "show nothing". */
    _applyCondition: function (gr, condition) {
        var trimmed = condition ? String(condition).replace(/^\s+|\s+$/g, '') : ''
        if (trimmed) {
            gr.addEncodedQuery(trimmed)
        }
    },

    _queryNodes: function (condition, detailFields) {
        var rows = []
        var gr = new GlideRecord(this.NODE)
        this._applyCondition(gr, condition)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                description: gr.getValue('description') || '',
                type: gr.getValue('type') || '',
                type_label: gr.getDisplayValue('type') || '',
                tags: gr.getValue('tags') || '',
                tags_display: gr.getDisplayValue('tags') || '',
                source_table: gr.getValue('source_table') || '',
                source_id: gr.getValue('source_id') || '',
                details: this._detailValues(gr, detailFields),
            })
        }
        return rows
    },

    _queryEntries: function (condition, detailFields) {
        var rows = []
        var gr = new GlideRecord(this.ENTRY)
        this._applyCondition(gr, condition)
        gr.orderBy('order')
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                description: gr.getValue('description') || '',
                node: gr.getValue('node') || '',
                order: parseInt(gr.getValue('order') || '0', 10),
                type: gr.getValue('type') || '',
                type_label: gr.getDisplayValue('type') || '',
                tags: gr.getValue('tags') || '',
                tags_display: gr.getDisplayValue('tags') || '',
                source_table: gr.getValue('source_table') || '',
                source_id: gr.getValue('source_id') || '',
                details: this._detailValues(gr, detailFields),
            })
        }
        return rows
    },

    _queryLinks: function (condition, detailFields) {
        var rows = []
        var gr = new GlideRecord(this.LINK)
        this._applyCondition(gr, condition)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                description: gr.getValue('description') || '',
                type: gr.getValue('type') || '',
                type_label: gr.getDisplayValue('type') || '',
                source: gr.getValue('source') || '',
                source_entry: gr.getValue('source_entry') || '',
                target: gr.getValue('target') || '',
                target_entry: gr.getValue('target_entry') || '',
                tags: gr.getValue('tags') || '',
                tags_display: gr.getDisplayValue('tags') || '',
                source_table: gr.getValue('source_table') || '',
                source_id: gr.getValue('source_id') || '',
                details: this._detailValues(gr, detailFields),
            })
        }
        return rows
    },

    _queryNodeTypes: function () {
        var rows = []
        var gr = new GlideRecord(this.NODE_TYPE)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                background_color: gr.getValue('background_color') || '',
                shape: gr.getValue('shape') || '',
                text_style: gr.getValue('text_style') || '',
            })
        }
        return rows
    },

    _queryEntryTypes: function () {
        var rows = []
        var gr = new GlideRecord(this.ENTRY_TYPE)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                background_color: gr.getValue('background_color') || '',
                shape: gr.getValue('shape') || '',
                text_style: gr.getValue('text_style') || '',
            })
        }
        return rows
    },

    _queryLinkTypes: function () {
        var rows = []
        var gr = new GlideRecord(this.LINK_TYPE)
        gr.orderBy('name')
        gr.query()
        while (gr.next()) {
            rows.push({
                sys_id: gr.getUniqueValue(),
                name: gr.getValue('name') || '',
                line_style: gr.getValue('line_style') || '',
                source_arrow: gr.getValue('source_arrow') || '',
                target_arrow: gr.getValue('target_arrow') || '',
            })
        }
        return rows
    },

    /** Unfiltered record counts, so the page can show hidden vs shown. */
    _totals: function () {
        return {
            nodes: this._countAll(this.NODE),
            entries: this._countAll(this.ENTRY),
            links: this._countAll(this.LINK),
        }
    },

    _countAll: function (table) {
        var aggregate = new GlideAggregate(table)
        aggregate.addAggregate('COUNT')
        aggregate.query()
        if (aggregate.next()) {
            return parseInt(aggregate.getAggregate('COUNT') || '0', 10)
        }
        return 0
    },

    /** Every Node sys_id that exists — independent of any filter. */
    _existingNodeIds: function () {
        var ids = {}
        var gr = new GlideRecord(this.NODE)
        gr.query()
        while (gr.next()) {
            ids[gr.getUniqueValue()] = true
        }
        return ids
    },

    /**
     * Tolerant parse of node_positions. A malformed value is reported and
     * treated as empty — it never throws and never blocks the graph.
     */
    _parsePositions: function (raw, existingNodeIds) {
        var result = { positions: [], orphans: [], error: '' }
        var text = raw ? String(raw).replace(/^\s+|\s+$/g, '') : ''
        if (!text) {
            return result
        }

        var parsed = null
        try {
            parsed = JSON.parse(text)
        } catch (e) {
            result.error = 'Node Positions is not valid JSON and was ignored.'
            return result
        }
        if (!parsed || !this._isArray(parsed)) {
            result.error = 'Node Positions is not a JSON array and was ignored.'
            return result
        }

        var skipped = 0
        for (var i = 0; i < parsed.length; i++) {
            var entry = parsed[i]
            if (!entry || typeof entry != 'object' || this._isArray(entry)) {
                skipped++
                continue
            }
            var node = entry.node ? String(entry.node) : ''
            var x = Number(entry.x)
            var y = Number(entry.y)
            if (!node || isNaN(x) || isNaN(y)) {
                skipped++
                continue
            }
            var position = { node: node, x: x, y: y }
            if (existingNodeIds[node]) {
                result.positions.push(position)
            } else {
                result.orphans.push(position)
            }
        }
        if (skipped && !result.error) {
            result.error = 'Node Positions contained ' + skipped + ' malformed entr(ies) which were ignored.'
        }
        return result
    },

    _isArray: function (value) {
        return Object.prototype.toString.call(value) === '[object Array]'
    },

    /* ------------------------------------------------------------------ *
     * 3. savePositions
     * ------------------------------------------------------------------ */
    savePositions: function (graphId, positions) {
        var g = new GlideRecord(this.GRAPH)
        if (!graphId || !g.get(String(graphId))) {
            return { error: 'Graph not found: ' + graphId }
        }
        if (!positions || !this._isArray(positions)) {
            return { error: 'positions must be an array of { node, x, y }' }
        }

        var existing = this._existingNodeIds()
        var clean = []
        var seen = {}
        var droppedOrphans = 0
        var droppedInvalid = 0

        for (var i = 0; i < positions.length; i++) {
            var entry = positions[i]
            if (!entry || typeof entry != 'object' || this._isArray(entry)) {
                droppedInvalid++
                continue
            }
            var node = entry.node ? String(entry.node) : ''
            var x = Number(entry.x)
            var y = Number(entry.y)
            if (!node || node.length != 32 || isNaN(x) || isNaN(y)) {
                droppedInvalid++
                continue
            }
            if (!existing[node]) {
                droppedOrphans++
                continue
            }
            if (seen[node]) {
                continue
            }
            seen[node] = true
            clean.push({ node: node, x: Math.round(x), y: Math.round(y) })
        }

        // Only node_positions is touched on the Graph record.
        g.setValue('node_positions', JSON.stringify(clean))
        g.update()

        return {
            saved: clean.length,
            droppedOrphans: droppedOrphans,
            droppedInvalid: droppedInvalid,
            positions: clean,
        }
    },

    /* ------------------------------------------------------------------ *
     * 4. saveFilters
     * ------------------------------------------------------------------ */
    saveFilters: function (graphId, filters) {
        var g = new GlideRecord(this.GRAPH)
        if (!graphId || !g.get(String(graphId))) {
            return { error: 'Graph not found: ' + graphId }
        }
        var input = filters && typeof filters == 'object' ? filters : {}
        var keys = ['filter_nodes', 'filter_node_entries', 'filter_links']
        var written = {}
        for (var i = 0; i < keys.length; i++) {
            var key = keys[i]
            var value = typeof input[key] == 'undefined' || input[key] === null ? '' : String(input[key])
            written[key] = value.replace(/^\s+|\s+$/g, '')
            g.setValue(key, written[key])
        }
        g.update()
        return { saved: true, filters: written }
    },

    /* ------------------------------------------------------------------ *
     * Reference / tag picker support for the condition builders.
     * ------------------------------------------------------------------ */
    searchReferences: function (table, term, limit) {
        var target = String(table || '')
        if (this.REFERENCEABLE.indexOf(target) === -1) {
            return { table: target, records: [], error: 'Reference search not allowed for ' + target }
        }
        var max = parseInt(limit || '20', 10)
        if (isNaN(max) || max < 1 || max > 100) {
            max = 20
        }
        var display = this._displayField(target)
        var records = []
        var gr = new GlideRecord(target)
        var search = term ? String(term).replace(/^\s+|\s+$/g, '') : ''
        if (search) {
            gr.addQuery(display, 'CONTAINS', search)
        }
        gr.orderBy(display)
        gr.setLimit(max)
        gr.query()
        var isType = this.TYPE_TABLE_NAMES.indexOf(target) !== -1
        while (gr.next()) {
            var label = gr.getDisplayValue() || gr.getValue(display) || gr.getUniqueValue()
            // Types of different providers may share a name — show the provider.
            if (isType && gr.getValue('provider')) {
                label += ' (' + gr.getValue('provider') + ')'
            }
            records.push({ sys_id: gr.getUniqueValue(), display: label })
        }
        return { table: target, records: records }
    },

    _displayField: function (table) {
        var gr = new GlideRecord('sys_dictionary')
        gr.addQuery('name', table)
        gr.addQuery('display', true)
        gr.setLimit(1)
        gr.query()
        if (gr.next()) {
            return gr.getValue('element') || 'name'
        }
        return 'name'
    },

    /* ------------------------------------------------------------------ *
     * Record Information — configurable detail fields
     *
     * The Graph record holds one field list per selection kind. The list is
     * order significant: the panel renders the fields exactly as configured.
     * Anything not configured falls back to DEFAULT_DETAIL_FIELDS, so a new
     * graph still shows something useful.
     * ------------------------------------------------------------------ */

    /**
     * Resolve a configured field list into display metadata. Unknown or
     * inactive fields are skipped, so removing a column from the table never
     * breaks the panel.
     */
    _detailFields: function (table, configured, defaults) {
        var names = this._splitFieldList(configured)
        if (!names.length) {
            names = this._splitFieldList((defaults || []).join(','))
        }
        var fields = []
        for (var i = 0; i < names.length; i++) {
            var meta = this._fieldMeta(table, names[i])
            if (meta) {
                fields.push(meta)
            }
        }
        return fields
    },

    _splitFieldList: function (value) {
        var names = []
        var seen = {}
        var parts = String(value || '').split(',')
        for (var i = 0; i < parts.length; i++) {
            var name = parts[i].replace(/^\s+|\s+$/g, '')
            if (!name || seen[name]) {
                continue
            }
            seen[name] = true
            names.push(name)
        }
        return names
    },

    /** Label and type for a field path, dot-walking through reference fields. */
    _fieldMeta: function (table, path) {
        var parts = String(path).split('.')
        var current = String(table)
        var labels = []
        var meta = null
        for (var i = 0; i < parts.length; i++) {
            meta = this._elementMeta(current, parts[i])
            if (!meta) {
                return null
            }
            labels.push(meta.label)
            if (i < parts.length - 1) {
                if (!meta.reference) {
                    return null
                }
                current = meta.reference
            }
        }
        return {
            name: String(path),
            label: labels.join(' → '),
            type: meta.type,
            reference: meta.reference,
        }
    },

    /** Dictionary lookup with parent-table fallback, cached per request. */
    _elementMeta: function (table, element) {
        var key = table + '.' + element
        if (typeof this._metaCache[key] != 'undefined') {
            return this._metaCache[key]
        }
        var meta = null
        var current = String(table)
        var guard = 0
        while (current && !meta && guard < 10) {
            guard++
            var gr = new GlideRecord('sys_dictionary')
            gr.addQuery('name', current)
            gr.addQuery('element', element)
            gr.addQuery('active', true)
            gr.setLimit(1)
            gr.query()
            if (gr.next()) {
                meta = {
                    label: gr.getValue('column_label') || element,
                    type: gr.getValue('internal_type') || 'string',
                    reference: gr.getValue('reference') || '',
                }
            } else {
                current = this._superClass(current)
            }
        }
        if (!meta && element == 'sys_tags') {
            // Virtual platform tag field — it has no dictionary row.
            meta = { label: 'Tags (platform)', type: 'glide_list', reference: 'label' }
        }
        this._metaCache[key] = meta
        return meta
    },

    _superClass: function (table) {
        var gr = new GlideRecord('sys_db_object')
        gr.addQuery('name', table)
        gr.setLimit(1)
        gr.query()
        if (!gr.next()) {
            return ''
        }
        var superId = gr.getValue('super_class')
        if (!superId) {
            return ''
        }
        var parent = new GlideRecord('sys_db_object')
        if (parent.get(superId)) {
            return parent.getValue('name') || ''
        }
        return ''
    },

    /** Field types rendered as a clickable link in the canvas panel. */
    LINKABLE_TYPES: ['url', 'glide_url'],

    /**
     * One { field, label, value, type, href } row per configured field, in
     * order. `href` is only set for URL fields with a safe target — the panel
     * renders a link when it is present and plain text otherwise.
     */
    _detailValues: function (gr, fields) {
        var values = []
        var list = fields || []
        for (var i = 0; i < list.length; i++) {
            var value = this._detailValue(gr, list[i])
            values.push({
                field: list[i].name,
                label: list[i].label,
                value: value,
                type: list[i].type,
                href: this._detailHref(list[i], value),
            })
        }
        return values
    },

    /**
     * Safe link target for a URL field, or '' when the value must stay text.
     * Only http(s) and instance relative paths are allowed, so values such as
     * `javascript:...` or `data:...` can never become a clickable link.
     */
    _detailHref: function (field, value) {
        if (this.LINKABLE_TYPES.indexOf(String(field.type)) === -1) {
            return ''
        }
        var text = String(value || '').replace(/^\s+|\s+$/g, '')
        if (!text) {
            return ''
        }
        if (/^https?:\/\//i.test(text)) {
            return text
        }
        // Instance relative target, e.g. /incident.do?sys_id=...
        if (text.indexOf('/') === 0 && text.indexOf('//') !== 0) {
            return text
        }
        // Any other scheme (javascript:, data:, file:, ...) is never linked.
        if (/^[a-z][a-z0-9+.\-]*:/i.test(text)) {
            return ''
        }
        // Scheme-less value such as www.example.com — default to https.
        return 'https://' + text
    },

    _detailValue: function (gr, field) {
        var target = this._resolve(gr, field.name)
        if (!target) {
            return ''
        }
        var text = ''
        try {
            var display = target.record.getDisplayValue(target.element)
            text = display === null || typeof display == 'undefined' ? '' : String(display)
            if (!text) {
                var raw = target.record.getValue(target.element)
                text = raw === null || typeof raw == 'undefined' ? '' : String(raw)
            }
        } catch (e) {
            return ''
        }
        if (field.type == 'boolean') {
            return text == 'true' || text == '1' ? gs.getMessage('Yes') : gs.getMessage('No')
        }
        if (!text && (field.name == 'source_entry' || field.name == 'target_entry')) {
            return gs.getMessage('(node border)')
        }
        return text
    },

    /** Walk a dotted path to the record that holds the final element. */
    _resolve: function (gr, path) {
        var parts = String(path).split('.')
        var record = gr
        for (var i = 0; i < parts.length - 1; i++) {
            var name = parts[i]
            if (!record.isValidField(name)) {
                return null
            }
            var element = record[name]
            if (!element || element.nil() || typeof element.getRefRecord != 'function') {
                return null
            }
            var referenced = element.getRefRecord()
            if (!referenced || !referenced.isValidRecord()) {
                return null
            }
            record = referenced
        }
        return { record: record, element: parts[parts.length - 1] }
    },

    type: 'MyGraphService',
}
