/**
 * MyGraphAPI — public API for extension apps that fill MyGraph.
 *
 * Concept and contract: docs/MYGRAPH_EXTENSION_API.md
 *
 *     var api = new x_894404_mygraph.MyGraphAPI('x_acme_tables')
 *     api.ensureNodeType('table', { label: 'Table' })
 *     var run = api.beginSync()
 *     api.upsertNode(tableGr, { name: 'incident', type: 'table' })
 *     run.finish({ removeStale: true })
 *
 * An instance is bound to one provider. It only ever changes or removes
 * records of that provider; manual records (provider empty) and records of
 * other providers are never touched. Invalid input throws an Error whose
 * message starts with "MyGraphAPI:". Return values are sys_ids or counts.
 */
var MyGraphAPI = Class.create()

MyGraphAPI.prototype = {
    version: '1.1',

    ROLE: 'x_894404_mygraph.integration',

    NODE: 'x_894404_mygraph_node',
    ENTRY: 'x_894404_mygraph_node_entry',
    LINK: 'x_894404_mygraph_link',

    TYPE_TABLES: {
        node: 'x_894404_mygraph_node_type',
        entry: 'x_894404_mygraph_entry_type',
        link: 'x_894404_mygraph_link_type',
    },

    /** Table that references each type table, for the "type in use" check. */
    TYPE_USERS: {
        node: 'x_894404_mygraph_node',
        entry: 'x_894404_mygraph_node_entry',
        link: 'x_894404_mygraph_link',
    },

    /** Style fields a provider may set per type kind, with their allowed values. */
    TYPE_FIELDS: {
        node: {
            shape: ['rectangle', 'rounded_rectangle', 'ellipse', 'diamond', 'hexagon', 'parallelogram'],
            background_color: null,
            text_style: ['normal', 'bold', 'italic', 'bold_italic', 'uppercase', 'bold_uppercase'],
        },
        entry: {
            shape: ['rectangle', 'rounded_rectangle', 'ellipse', 'diamond', 'hexagon', 'parallelogram'],
            background_color: null,
            text_style: ['normal', 'bold', 'italic', 'bold_italic', 'uppercase', 'bold_uppercase'],
        },
        link: {
            line_style: ['solid', 'dashed', 'dotted', 'dash_dot', 'double'],
            source_arrow: ['none', 'arrow', 'open_arrow', 'circle', 'hollow_circle', 'diamond', 'hollow_diamond', 'bar'],
            target_arrow: ['none', 'arrow', 'open_arrow', 'circle', 'hollow_circle', 'diamond', 'hollow_diamond', 'bar'],
        },
    },

    MAX_LENGTH: { provider: 100, key: 100, label: 100, name: 160, description: 1000 },

    initialize: function (provider) {
        var name = this._trim(provider)
        if (!name) {
            this._fail('a provider is required, e.g. the scope name of the calling app')
        }
        if (name.length > this.MAX_LENGTH.provider) {
            this._fail('the provider must not exceed ' + this.MAX_LENGTH.provider + ' characters')
        }
        if (!gs.hasRole(this.ROLE)) {
            this._fail('the current user needs the role ' + this.ROLE)
        }
        this.provider = name
        this._typeIds = { node: {}, entry: {}, link: {} }
        this._ids = {}
        this._run = null
    },

    /* ------------------------------------------------------------------ *
     * Types
     * ------------------------------------------------------------------ */

    /** values: { label, shape, background_color, text_style } → sys_id */
    ensureNodeType: function (key, values) {
        return this._ensureType('node', key, values)
    },

    /** values: { label, shape, background_color, text_style } → sys_id */
    ensureEntryType: function (key, values) {
        return this._ensureType('entry', key, values)
    },

    /** values: { label, line_style, source_arrow, target_arrow } → sys_id */
    ensureLinkType: function (key, values) {
        return this._ensureType('link', key, values)
    },

    /* ------------------------------------------------------------------ *
     * Nodes, entries, links
     * ------------------------------------------------------------------ */

    /** values: { name, type, description } → sys_id. type is required when the node is created. */
    upsertNode: function (source, values) {
        var what = 'upsertNode'
        var src = this._source(source, what)
        var input = this._object(values, what)
        var fields = {}
        this._text(input, fields, 'name')
        this._text(input, fields, 'description')
        if (this._has(input.type)) {
            fields.type = this._typeId('node', input.type, what)
        } else if (!this._find(this.NODE, src)) {
            this._fail(what + ': type is required when a node is created')
        }
        return this._upsert(this.NODE, src, fields, what)
    },

    /**
     * node: sys_id, GlideRecord or source of a node of this provider.
     * values: { name, type, order, description } → sys_id. type is required when the entry is created.
     */
    upsertEntry: function (node, source, values) {
        var what = 'upsertEntry'
        var src = this._source(source, what)
        var input = this._object(values, what)
        var fields = { node: this._recordId(this.NODE, node, what + ' (node)') }
        this._text(input, fields, 'name')
        this._text(input, fields, 'description')
        if (this._has(input.order)) {
            var order = Number(input.order)
            if (isNaN(order) || Math.floor(order) !== order) {
                this._fail(what + ': order must be an integer')
            }
            fields.order = String(order)
        }
        if (this._has(input.type)) {
            fields.type = this._typeId('entry', input.type, what)
        } else if (!this._find(this.ENTRY, src)) {
            this._fail(what + ': type is required when an entry is created')
        }
        return this._upsert(this.ENTRY, src, fields, what)
    },

    /**
     * spec: { from, to, fromEntry, toEntry, type, name, description } → sys_id
     *
     * from / to / fromEntry / toEntry always describe the whole edge: a
     * missing fromEntry / toEntry means the link ends at the node border.
     * An entry must belong to its node. type is required when the link is created.
     */
    upsertLink: function (source, spec) {
        var what = 'upsertLink'
        var src = this._source(source, what)
        var input = this._object(spec, what)
        if (!this._has(input.from) || !this._has(input.to)) {
            this._fail(what + ': from and to are required')
        }
        var fields = {
            source: this._recordId(this.NODE, input.from, what + ' (from)'),
            target: this._recordId(this.NODE, input.to, what + ' (to)'),
            source_entry: '',
            target_entry: '',
        }
        if (this._has(input.fromEntry)) {
            fields.source_entry = this._entryOf(fields.source, input.fromEntry, what + ' (fromEntry)')
        }
        if (this._has(input.toEntry)) {
            fields.target_entry = this._entryOf(fields.target, input.toEntry, what + ' (toEntry)')
        }
        this._text(input, fields, 'name')
        this._text(input, fields, 'description')
        if (this._has(input.type)) {
            fields.type = this._typeId('link', input.type, what)
        } else if (!this._find(this.LINK, src)) {
            this._fail(what + ': type is required when a link is created')
        }
        return this._upsert(this.LINK, src, fields, what)
    },

    /* ------------------------------------------------------------------ *
     * Sync runs: full sync, or sync of one node
     * ------------------------------------------------------------------ */

    /**
     * Starts a sync run. Every upsert until finish() marks its record with
     * the ID of the run (sync_run) and its start time (last_synced).
     * The run ID — not the time — decides, so two runs within the same
     * second are told apart correctly.
     *
     * beginSync()            full sync: finish({ removeStale: true }) removes
     *                        every link, entry and node of this provider the
     *                        run did not touch.
     * beginSync({ node })    node sync: finish({ removeStale: true }) only
     *                        removes untouched entries of that node and
     *                        untouched links going out from it. The node
     *                        itself and everything else stay. node is a node
     *                        reference; a source may name a node that the run
     *                        creates — it is resolved at finish().
     */
    beginSync: function (options) {
        if (this._run) {
            this._fail('beginSync: a sync run is already active for this instance')
        }
        var input = this._object(options, 'beginSync')
        var scope = null
        if (this._has(input.node)) {
            scope = this._nodeScope(input.node, 'beginSync (node)')
        }
        var run = {
            id: gs.generateGUID(),
            stamp: new GlideDateTime().getValue(),
            scope: scope,
            created: 0,
            updated: 0,
            unchanged: 0,
            finished: false,
        }
        this._run = run
        var api = this
        return {
            id: run.id,
            stamp: run.stamp,
            finish: function (options) {
                return api._finishSync(run, options)
            },
        }
    },

    _finishSync: function (run, options) {
        if (run.finished) {
            this._fail('finish: this sync run is already finished')
        }
        run.finished = true
        if (this._run === run) {
            this._run = null
        }
        var removed = 0
        if (options && options.removeStale) {
            var stale = function (gr) {
                return gr.getValue('sync_run') != run.id
            }
            if (run.scope) {
                // Node sync: only the node's own entries and outgoing links.
                var nodeId = run.scope.id || this._find(this.NODE, run.scope.source)
                if (nodeId) {
                    removed += this._removeWhere(this.LINK, stale, { source: nodeId })
                    removed += this._removeWhere(this.ENTRY, stale, { node: nodeId })
                }
            } else {
                // Full sync. Links first, then entries, then nodes: cascades
                // only reach records not owned by this provider (manual additions).
                removed += this._removeWhere(this.LINK, stale)
                removed += this._removeWhere(this.ENTRY, stale)
                removed += this._removeWhere(this.NODE, stale)
            }
            this._ids = {}
        }
        return { created: run.created, updated: run.updated, unchanged: run.unchanged, removed: removed }
    },

    /**
     * Scope of a node sync: { id } for an existing node (sys_id or MyGraph
     * GlideRecord), or { source } for a node of this provider that may only
     * be created during the run.
     */
    _nodeScope: function (ref, what) {
        var isRecord = ref && typeof ref == 'object' && typeof ref.getUniqueValue == 'function'
        if (isRecord && String(ref.getTableName()) != this.NODE) {
            return { source: this._source(ref, what) }
        }
        if (!isRecord && ref && typeof ref == 'object' && this._has(ref.table)) {
            return { source: this._source(ref, what) }
        }
        return { id: this._recordId(this.NODE, ref, what) }
    },

    /* ------------------------------------------------------------------ *
     * Lookups and removal
     * ------------------------------------------------------------------ */

    findNode: function (source) {
        return this._find(this.NODE, this._source(source, 'findNode'))
    },

    findEntry: function (source) {
        return this._find(this.ENTRY, this._source(source, 'findEntry'))
    },

    findLink: function (source) {
        return this._find(this.LINK, this._source(source, 'findLink'))
    },

    /** Removes the link, entry and node of this provider for that source. → true if anything was removed */
    removeBySource: function (source) {
        var src = this._source(source, 'removeBySource')
        var removed = 0
        var tables = [this.LINK, this.ENTRY, this.NODE]
        for (var i = 0; i < tables.length; i++) {
            var id = this._find(tables[i], src)
            if (id && this._delete(tables[i], id)) {
                removed++
            }
        }
        this._ids = {}
        return removed > 0
    },

    /**
     * Removes every link, entry and node of this provider, then every type of
     * this provider that is no longer used. → number of removed records
     */
    removeAll: function () {
        var all = function () {
            return true
        }
        var removed = 0
        removed += this._removeWhere(this.LINK, all)
        removed += this._removeWhere(this.ENTRY, all)
        removed += this._removeWhere(this.NODE, all)
        var kinds = ['link', 'entry', 'node']
        for (var i = 0; i < kinds.length; i++) {
            removed += this._removeUnusedTypes(kinds[i])
        }
        this._ids = {}
        this._typeIds = { node: {}, entry: {}, link: {} }
        return removed
    },

    /* ------------------------------------------------------------------ *
     * Internals
     * ------------------------------------------------------------------ */

    _ensureType: function (kind, key, values) {
        var what = 'ensure' + kind.charAt(0).toUpperCase() + kind.slice(1) + 'Type'
        var typeKey = this._key(key, what)
        var input = this._object(values, what)
        var gr = new GlideRecord(this.TYPE_TABLES[kind])
        gr.addQuery('provider', this.provider)
        gr.addQuery('key', typeKey)
        gr.setLimit(1)
        gr.query()
        var exists = gr.next()
        if (!exists) {
            gr.initialize()
            gr.setValue('provider', this.provider)
            gr.setValue('key', typeKey)
            gr.setValue('name', this._clip(this._trim(input.label) || typeKey, 'label'))
        }
        var changed = false
        if (exists && this._has(input.label)) {
            changed = this._set(gr, 'name', this._clip(this._trim(input.label), 'label')) || changed
        }
        var allowed = this.TYPE_FIELDS[kind]
        for (var field in allowed) {
            if (!allowed.hasOwnProperty(field) || !this._has(input[field])) {
                continue
            }
            var value = this._trim(input[field])
            if (allowed[field] && allowed[field].indexOf(value) === -1) {
                this._fail(what + ': ' + field + ' must be one of ' + allowed[field].join(', '))
            }
            changed = this._set(gr, field, value) || changed
        }
        var id
        if (!exists) {
            id = this._save(gr, 'insert', what)
        } else if (changed) {
            id = this._save(gr, 'update', what)
        } else {
            id = gr.getUniqueValue()
        }
        this._typeIds[kind][typeKey] = id
        return id
    },

    _typeId: function (kind, key, what) {
        var typeKey = this._key(key, what + ' (type)')
        var cached = this._typeIds[kind][typeKey]
        if (cached) {
            return cached
        }
        var gr = new GlideRecord(this.TYPE_TABLES[kind])
        gr.addQuery('provider', this.provider)
        gr.addQuery('key', typeKey)
        gr.setLimit(1)
        gr.query()
        if (!gr.next()) {
            this._fail(
                what +
                    ': unknown ' +
                    kind +
                    ' type key "' +
                    typeKey +
                    '" for provider ' +
                    this.provider +
                    ' (create it with ensure' +
                    kind.charAt(0).toUpperCase() +
                    kind.slice(1) +
                    'Type first)',
            )
        }
        this._typeIds[kind][typeKey] = gr.getUniqueValue()
        return this._typeIds[kind][typeKey]
    },

    _upsert: function (table, src, fields, what) {
        var gr = new GlideRecord(table)
        var cached = this._ids[this._cacheKey(table, src)]
        var exists = cached ? gr.get(cached) : this._query(gr, table, src)
        if (exists && gr.getValue('provider') != this.provider) {
            exists = false
            gr = new GlideRecord(table)
        }
        if (!exists) {
            gr.initialize()
            gr.setValue('provider', this.provider)
            gr.setValue('source_table', src.table)
            gr.setValue('source_id', src.id)
        }
        var changed = false
        for (var name in fields) {
            if (fields.hasOwnProperty(name)) {
                changed = this._set(gr, name, fields[name]) || changed
            }
        }
        changed = exists && changed
        var run = this._run
        if (run) {
            gr.setValue('sync_run', run.id)
            gr.setValue('last_synced', run.stamp)
        }
        var id
        if (!exists) {
            id = this._save(gr, 'insert', what)
            if (run) {
                run.created++
            }
        } else if (changed || run) {
            id = this._save(gr, 'update', what)
            if (run) {
                run[changed ? 'updated' : 'unchanged']++
            }
        } else {
            id = gr.getUniqueValue()
        }
        this._ids[this._cacheKey(table, src)] = id
        return id
    },

    _find: function (table, src) {
        var key = this._cacheKey(table, src)
        if (this._ids[key]) {
            return this._ids[key]
        }
        var gr = new GlideRecord(table)
        if (!this._query(gr, table, src)) {
            return null
        }
        this._ids[key] = gr.getUniqueValue()
        return this._ids[key]
    },

    /** Positions gr on the record of this provider for src. → true when found */
    _query: function (gr, table, src) {
        gr.addQuery('provider', this.provider)
        gr.addQuery('source_table', src.table)
        gr.addQuery('source_id', src.id)
        gr.setLimit(1)
        gr.query()
        return gr.next()
    },

    _cacheKey: function (table, src) {
        return table + '|' + src.table + '|' + src.id
    },

    /**
     * Resolves a node / entry reference:
     * - sys_id string (any record of the table, also manual ones)
     * - GlideRecord of the MyGraph table itself
     * - source ({ table, id } or the original GlideRecord) of a record of this provider
     */
    _recordId: function (table, ref, what) {
        if (!this._has(ref)) {
            this._fail(what + ' is required')
        }
        if (ref && typeof ref == 'object' && typeof ref.getUniqueValue == 'function') {
            if (String(ref.getTableName()) == table) {
                return this._existing(table, String(ref.getUniqueValue()), what)
            }
            return this._sourceRecord(table, ref, what)
        }
        if (ref && typeof ref == 'object' && this._has(ref.table)) {
            return this._sourceRecord(table, ref, what)
        }
        return this._existing(table, this._trim(ref), what)
    },

    _sourceRecord: function (table, ref, what) {
        var src = this._source(ref, what)
        var id = this._find(table, src)
        if (!id) {
            this._fail(
                what + ': no record of provider ' + this.provider + ' for source ' + src.table + ' / ' + src.id,
            )
        }
        return id
    },

    _existing: function (table, id, what) {
        var key = table + '|#|' + id
        if (this._ids[key]) {
            return id
        }
        var gr = new GlideRecord(table)
        if (!id || !gr.get(id)) {
            this._fail(what + ': record ' + id + ' not found in ' + table)
        }
        this._ids[key] = id
        return id
    },

    /** Entry reference that must belong to nodeId. → entry sys_id */
    _entryOf: function (nodeId, ref, what) {
        var entryId = this._recordId(this.ENTRY, ref, what)
        var gr = new GlideRecord(this.ENTRY)
        gr.get(entryId)
        if (gr.getValue('node') != nodeId) {
            this._fail(what + ': entry ' + entryId + ' does not belong to node ' + nodeId)
        }
        return entryId
    },

    /** Normalises a source to { table, id }. Accepts { table, id } or a GlideRecord of the original. */
    _source: function (source, what) {
        var table = ''
        var id = ''
        if (source && typeof source == 'object' && typeof source.getUniqueValue == 'function') {
            table = this._trim(
                typeof source.getRecordClassName == 'function' ? source.getRecordClassName() : source.getTableName(),
            )
            id = this._trim(source.getUniqueValue())
        } else if (source && typeof source == 'object') {
            table = this._trim(source.table)
            id = this._trim(source.id)
        }
        if (!/^[a-z0-9_]{1,80}$/.test(table)) {
            this._fail(what + ': source table is missing or invalid')
        }
        if (!/^[A-Za-z0-9_]{1,32}$/.test(id)) {
            this._fail(what + ': source id is missing or invalid')
        }
        return { table: table, id: id }
    },

    /** Deletes records of this provider matching the optional field filter and the predicate. */
    _removeWhere: function (table, predicate, filter) {
        var ids = []
        var gr = new GlideRecord(table)
        gr.addQuery('provider', this.provider)
        for (var field in filter || {}) {
            if (filter.hasOwnProperty(field)) {
                gr.addQuery(field, filter[field])
            }
        }
        gr.query()
        while (gr.next()) {
            if (predicate(gr)) {
                ids.push(gr.getUniqueValue())
            }
        }
        var removed = 0
        for (var i = 0; i < ids.length; i++) {
            if (this._delete(table, ids[i])) {
                removed++
            }
        }
        return removed
    },

    _removeUnusedTypes: function (kind) {
        var removed = 0
        var gr = new GlideRecord(this.TYPE_TABLES[kind])
        gr.addQuery('provider', this.provider)
        gr.query()
        var ids = []
        while (gr.next()) {
            ids.push(gr.getUniqueValue())
        }
        for (var i = 0; i < ids.length; i++) {
            var users = new GlideRecord(this.TYPE_USERS[kind])
            users.addQuery('type', ids[i])
            users.setLimit(1)
            users.query()
            if (!users.hasNext() && this._delete(this.TYPE_TABLES[kind], ids[i])) {
                removed++
            }
        }
        return removed
    },

    /** Deletes one record. A record that is already gone (cascade) counts as not removed. */
    _delete: function (table, id) {
        var gr = new GlideRecord(table)
        if (!gr.get(id)) {
            return false
        }
        return !!gr.deleteRecord()
    },

    /** Sets a value and reports whether it differs from the stored one. */
    _set: function (gr, name, value) {
        var before = gr.getValue(name)
        var next = value === null || typeof value == 'undefined' ? '' : String(value)
        gr.setValue(name, next)
        return (before === null || typeof before == 'undefined' ? '' : String(before)) !== next
    },

    _save: function (gr, operation, what) {
        var id = operation == 'insert' ? gr.insert() : gr.update()
        if (!id) {
            var message = typeof gr.getLastErrorMessage == 'function' ? gr.getLastErrorMessage() : ''
            this._fail(what + ': could not ' + operation + ' ' + gr.getTableName() + (message ? ': ' + message : ''))
        }
        return String(id)
    },

    _key: function (key, what) {
        var value = this._trim(key)
        if (!value) {
            this._fail(what + ': a type key is required')
        }
        if (value.length > this.MAX_LENGTH.key) {
            this._fail(what + ': a type key must not exceed ' + this.MAX_LENGTH.key + ' characters')
        }
        return value
    },

    /** Copies a text field when it was passed (null / undefined = leave unchanged), clipped to its length. */
    _text: function (input, fields, name) {
        if (typeof input[name] == 'undefined' || input[name] === null) {
            return
        }
        fields[name] = this._clip(String(input[name]), name)
    },

    _clip: function (value, name) {
        var max = this.MAX_LENGTH[name]
        return max && value.length > max ? value.substring(0, max) : value
    },

    _object: function (value, what) {
        if (value === null || typeof value == 'undefined') {
            return {}
        }
        if (typeof value != 'object') {
            this._fail(what + ': values must be an object')
        }
        return value
    },

    _has: function (value) {
        return value !== null && typeof value != 'undefined' && this._trim(value) !== ''
    },

    _trim: function (value) {
        if (value === null || typeof value == 'undefined') {
            return ''
        }
        return String(value).replace(/^\s+|\s+$/g, '')
    },

    _fail: function (message) {
        throw new Error('MyGraphAPI: ' + message)
    },

    type: 'MyGraphAPI',
}
