/**
 * MyGraphTypeRules — before insert/update rule for the three type tables.
 *
 * - Manual types (provider empty) always use their name as key, so names of
 *   manual types stay unique as before.
 * - Types created by an extension (provider set) need a key; MyGraphAPI sets it.
 * - provider + key must be unique per table. Legacy manual types saved before
 *   the key column existed have an empty key and are matched by name.
 */
var MyGraphTypeRules = Class.create()

MyGraphTypeRules.prototype = {
    initialize: function () {},

    beforeSave: function (current) {
        var provider = this._trim(current.getValue('provider'))
        var key = provider ? this._trim(current.getValue('key')) : this._trim(current.getValue('name'))
        if (!key) {
            if (provider) {
                this._abort(current, 'A type created by ' + provider + ' needs a key.')
            }
            // Manual type without name: the mandatory name check reports it.
            return
        }
        if (current.getValue('key') != key) {
            current.setValue('key', key)
        }
        if (this._duplicateExists(current, provider, key)) {
            this._abort(
                current,
                provider
                    ? 'The provider ' + provider + ' already has a type with the key "' + key + '".'
                    : 'A manual type named "' + key + '" already exists.',
            )
        }
    },

    _duplicateExists: function (current, provider, key) {
        var table = current.getTableName()
        var id = current.getUniqueValue()

        var byKey = new GlideRecord(table)
        if (provider) {
            byKey.addQuery('provider', provider)
        } else {
            byKey.addNullQuery('provider')
        }
        byKey.addQuery('key', key)
        byKey.addQuery('sys_id', '!=', id)
        byKey.setLimit(1)
        byKey.query()
        if (byKey.hasNext()) {
            return true
        }
        if (provider) {
            return false
        }

        // Legacy manual types: no key stored yet, compare by name.
        var legacy = new GlideRecord(table)
        legacy.addNullQuery('provider')
        legacy.addNullQuery('key')
        legacy.addQuery('name', key)
        legacy.addQuery('sys_id', '!=', id)
        legacy.setLimit(1)
        legacy.query()
        return legacy.hasNext()
    },

    _abort: function (current, message) {
        gs.addErrorMessage(message)
        current.setAbortAction(true)
    },

    _trim: function (value) {
        return value === null || typeof value == 'undefined' ? '' : String(value).replace(/^\s+|\s+$/g, '')
    },

    type: 'MyGraphTypeRules',
}
