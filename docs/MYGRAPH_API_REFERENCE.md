# MyGraph API – Referenz für Erweiterungen

Schnittstellenbeschreibung für Apps, die MyGraph befüllen („Erweiterungen“).
API: `x_894404_mygraph.MyGraphAPI`, **Version 1.1**.

Datenmodell (Felder, Typen, Choice-Werte): [`MYGRAPH_SCHEMA.md`](MYGRAPH_SCHEMA.md).
Hintergrund und Designentscheidungen der Basis: [`MYGRAPH_EXTENSION_API.md`](MYGRAPH_EXTENSION_API.md) (für Erweiterungen nicht nötig).

---

## 1. Grundprinzip

- MyGraph stellt Nodes (Kästen), Node Entries (Zeilen in einem Node) und Links (Kanten) dar. Ihr Aussehen kommt aus Typen.
- Eine Erweiterung bildet ihre Fachdaten darauf ab und schreibt sie **ausschließlich über `MyGraphAPI`**. Andere Scopes dürfen die MyGraph-Tabellen nur lesen.
- Jeder Record, den eine Erweiterung anlegt, gehört ihr (**Provider**) und verweist auf sein **Original** (Tabelle + sys_id). Darüber erkennt die API bestehende Records wieder; es entstehen keine Duplikate.
- Records anderer Provider und manuell angelegte Records kann eine Erweiterung nicht ändern oder löschen.

## 2. Einrichtung

### 2.1 Voraussetzungen

- Die App **MyGraph** (Scope `x_894404_mygraph`) ist auf der Instanz installiert.
- Als **Provider-Kennung** verwendet die Erweiterung ihren eigenen Scope-Namen, z. B. `x_acme_mgtables`.

### 2.2 Rolle

Der Benutzer, unter dem die API aufgerufen wird, braucht die Rolle **`x_894404_mygraph.integration`**. Admins haben Zugriff auch ohne diese Rolle.

- Scheduled Job: Rolle dem *Run as*-Benutzer des Jobs geben.
- UI Action / „Jetzt synchronisieren“: Rolle den berechtigten Benutzern geben, oder die eigene Rolle der Erweiterung die MyGraph-Rolle enthalten lassen (`containsRoles`).

### 2.3 Cross-Scope-Privileg

Im SDK-Projekt der Erweiterung:

```ts
import { CrossScopePrivilege } from '@servicenow/sdk/core'

CrossScopePrivilege({
    $id: Now.ID['mygraph_api_execute'],
    operation: 'execute',
    status: 'allowed',
    targetName: 'MyGraphAPI',
    targetScope: 'x_894404_mygraph',
    targetType: 'sys_script_include',
})
```

Liest die Erweiterung MyGraph-Tabellen zusätzlich direkt, braucht sie je Tabelle ein Privileg mit `operation: 'read'`, `targetType: 'sys_db_object'`.

### 2.4 Aufruf

```js
var api = new x_894404_mygraph.MyGraphAPI('x_acme_mgtables')
```

Der Konstruktor wirft einen Fehler, wenn der Provider fehlt bzw. länger als 100 Zeichen ist oder die Rolle fehlt.

## 3. Begriffe und Parameter

| Begriff | Bedeutung |
|---|---|
| **source** | Das Original, das ein MyGraph-Record darstellt: `{ table: 'sys_db_object', id: '<sys_id>' }` **oder** der GlideRecord des Originals (dann wird dessen tatsächliche Klasse verwendet, z. B. `incident` statt `task`). |
| **Typ-key** | Technischer Schlüssel eines Typs, eindeutig je Provider, z. B. `table`. Wird bei `type` übergeben, nicht die sys_id. |
| **Node-/Entry-Referenz** (`node`, `from`, `to`, `fromEntry`, `toEntry`) | Eine sys_id des MyGraph-Records (auch manuell angelegter), ein GlideRecord der MyGraph-Tabelle **oder** eine source (bzw. der Original-GlideRecord) eines Records desselben Providers. |

## 4. Methoden

Alle Methoden geben sys_ids (String), `null`, `true`/`false` oder Zählwerte zurück, nie GlideRecords.

### 4.1 Typen

```js
api.ensureNodeType(key, { label, shape, background_color, text_style })    // → sys_id
api.ensureEntryType(key, { label, shape, background_color, text_style })   // → sys_id
api.ensureLinkType(key, { label, line_style, source_arrow, target_arrow }) // → sys_id
```

Legt den Typ des Providers mit diesem `key` an oder aktualisiert ihn. Bei jedem Sync aufrufen ist unbedenklich.

| Wert | Erlaubt | Default (bei Neuanlage) |
|---|---|---|
| `label` | Text, max. 100 Zeichen | = `key` |
| `shape` | `rectangle`, `rounded_rectangle`, `ellipse`, `diamond`, `hexagon`, `parallelogram` | `rectangle` |
| `background_color` | Hex-Farbe, z. B. `#e8f0fe` | Node: `#e8f0fe`, Entry: `#ffffff` |
| `text_style` | `normal`, `bold`, `italic`, `bold_italic`, `uppercase`, `bold_uppercase` | Node: `bold`, Entry: `normal` |
| `line_style` | `solid`, `dashed`, `dotted`, `dash_dot`, `double` | `solid` |
| `source_arrow` / `target_arrow` | `none`, `arrow`, `open_arrow`, `circle`, `hollow_circle`, `diamond`, `hollow_diamond`, `bar` | `none` / `arrow` |

Der Anzeigename (`label`) darf bei verschiedenen Providern gleich sein. In den Filtern zeigt MyGraph dann den Provider in Klammern.

### 4.2 Nodes

```js
api.upsertNode(source, { name, type, description })  // → sys_id
```

| Wert | Bedeutung |
|---|---|
| `name` | Anzeigename, max. 160 Zeichen |
| `type` | Node-Typ-key; **Pflicht bei Neuanlage** |
| `description` | max. 1000 Zeichen |

### 4.3 Entries

```js
api.upsertEntry(node, source, { name, type, order, description })  // → sys_id
```

| Wert | Bedeutung |
|---|---|
| `node` | Node-Referenz (siehe 3); Pflicht |
| `name` | max. 160 Zeichen |
| `type` | Entry-Typ-key; **Pflicht bei Neuanlage** |
| `order` | Ganzzahl, Sortierung im Node (Default 100) |
| `description` | max. 1000 Zeichen |

Gehört der Entry bereits zu einem anderen Node, wird er umgehängt.

### 4.4 Links

```js
api.upsertLink(source, { from, to, fromEntry, toEntry, type, name, description })  // → sys_id
```

| Wert | Bedeutung |
|---|---|
| `from`, `to` | Node-Referenzen; **immer Pflicht** |
| `fromEntry`, `toEntry` | Entry-Referenzen, optional. Fehlen sie, endet der Link am Node-Rand. Ein Entry **muss** zum jeweiligen Node gehören. |
| `type` | Link-Typ-key; **Pflicht bei Neuanlage** |
| `name`, `description` | wie bei Nodes |

`from`/`to`/`fromEntry`/`toEntry` beschreiben die Kante bei jedem Aufruf vollständig.

### 4.5 Arbeitsweisen: einzeln, pro Node, voll

Eine Erweiterung kann MyGraph auf drei Arten pflegen und sie kombinieren:

| Arbeitsweise | Aufruf | Was wird gelöscht? |
|---|---|---|
| **Einzeln** | `upsert*` ohne Lauf | nichts (gezielt löschen mit `removeBySource`) |
| **Pro Node** (empfohlen) | `beginSync({ node })` … `finish({ removeStale: true })` | nicht gelieferte Entries dieses Nodes und nicht gelieferte, von ihm **ausgehende** Links |
| **Voll** | `beginSync()` … `finish({ removeStale: true })` | alle nicht gelieferten Links, Entries und Nodes des Providers |

```js
var run = api.beginSync({ node: tableGr })   // oder api.beginSync() für einen vollen Sync
// … upsert* …
var result = run.finish({ removeStale: true })
// → { created, updated, unchanged, removed }
```

**Sync pro Node** (`beginSync({ node })`, ab Version 1.1):

- `node` ist eine Node-Referenz (siehe 3). Als source darf sie einen Node bezeichnen, der erst im Lauf angelegt wird; aufgelöst wird beim `finish`.
- Der Lauf liefert den Node selbst, alle seine Entries und alle von ihm ausgehenden Links. Andere Nodes (z. B. Ziele von Links) dürfen im Lauf ebenfalls angelegt oder aktualisiert werden.
- Beim Aufräumen bleiben der Node selbst, eingehende Links und alles außerhalb des Nodes unberührt. Einen Node entfernt man mit `removeBySource`.
- Typischer Einsatz: „Tabelle X aufnehmen“ bzw. „Tabelle X aktualisieren“, sodass entfernte Felder und Referenzen verschwinden.

**Voller Sync** (`beginSync()`):

- Die Erweiterung liefert bei jedem Lauf ihren gesamten Umfang.
- **Achtung:** Was ein voller Lauf nicht liefert, wird entfernt, auch einzeln oder pro Node ergänzte Records und auch dann, wenn sich nur die Eingrenzung der Erweiterung geändert hat. Wer einzeln oder pro Node ergänzt, sollte keinen vollen Sync mit `removeStale` verwenden.

**Für beide Läufe:**

- Ohne `removeStale` wird nichts gelöscht.
- Pro API-Instanz ist höchstens ein Lauf gleichzeitig aktiv; `finish` darf nur einmal aufgerufen werden.
- Zähler: `created` neu angelegt, `updated` geändert, `unchanged` geliefert, aber unverändert, `removed` beim Aufräumen gelöscht.

### 4.6 Abfragen und Löschen

```js
api.findNode(source)         // → sys_id | null
api.findEntry(source)        // → sys_id | null
api.findLink(source)         // → sys_id | null
api.removeBySource(source)   // → true, wenn etwas gelöscht wurde
api.removeAll()              // → Anzahl gelöschter Records
api.version                  // → '1.1'
```

- `removeBySource` löscht Link, Entry und Node dieses Providers zu dieser source (je Tabelle höchstens einen).
- `removeAll` löscht alle Links, Entries und Nodes des Providers und danach seine Typen, die nicht mehr verwendet werden. Für die Deinstallation oder einen kompletten Neuaufbau.

## 5. Verhalten im Detail

| Thema | Verhalten |
|---|---|
| **Teil-Updates** | Nur übergebene Werte werden geschrieben; `null`/`undefined` = unverändert. Ausnahme: Kantendefinition bei Links (4.4). |
| **Nutzerfelder** | `tags` und Positionen im Canvas gehören dem Nutzer; die API ändert sie nie. |
| **Texte** | werden auf die Feldlänge gekürzt (`name` 160, `description` 1000, Typ-`label` 100). |
| **Manuelle Ergänzungen** | Nutzer dürfen synchronisierte Nodes ergänzen (eigene Entries, Links). Das Aufräumen fasst sie nie an. Wird jedoch ein Node gelöscht, löscht die Plattform seine Entries und Links mit (auch manuelle). |
| **Löschketten** | Node löschen → Entries und Links des Nodes werden mitgelöscht. Entry löschen → Links verlieren nur den Entry-Bezug. Typen in Benutzung können nicht gelöscht werden. |
| **Navigation** | Das Details-Panel im Canvas zeigt für Records mit Quelle „Open the original record“. |
| **Performance** | Typ- und Record-Nachschläge werden innerhalb einer API-Instanz gecacht. Für einen Lauf eine Instanz verwenden. Große Läufe gehören in einen Scheduled Job. |

## 6. Fehler

Fehler werden als `Error` geworfen; die Meldung beginnt mit `MyGraphAPI:` und nennt Methode und Ursache. Es gibt keine stillen Teilerfolge: Was vor dem Fehler geschrieben wurde, bleibt geschrieben, der fehlerhafte Aufruf schreibt nichts.

Typische Ursachen:

- Provider fehlt oder Rolle fehlt (Konstruktor)
- source fehlt oder ist ungültig
- unbekannter Typ-key (vorher `ensure…Type` aufrufen)
- `type` fehlt bei Neuanlage
- Node/Entry-Referenz nicht gefunden
- Entry gehört nicht zum angegebenen Node
- ungültiger Choice-Wert bei Typen, `order` keine Ganzzahl
- `beginSync` bei bereits aktivem Lauf, `finish` doppelt aufgerufen

Empfehlung: Den gesamten Lauf in `try/catch` fassen und bei einem Fehler **kein** `finish({ removeStale: true })` aufrufen, sonst würde ein abgebrochener Lauf noch nicht gelieferte Records entfernen.

## 7. Beispiele

### 7.1 Eine Tabelle aufnehmen oder aktualisieren (Sync pro Node)

```js
function syncTable(api, tableName) {
    var table = new GlideRecord('sys_db_object')
    if (!table.get('name', tableName)) {
        return null
    }
    var run = api.beginSync({ node: table })
    try {
        api.upsertNode(table, { name: tableName, type: 'table' })
        var fields = new GlideRecord('sys_dictionary')
        fields.addQuery('name', tableName)
        fields.addNotNullQuery('element')
        fields.query()
        while (fields.next()) {
            api.upsertEntry(table, fields, { name: fields.getValue('element'), type: 'field' })
            var refTable = fields.getValue('reference')
            var target = new GlideRecord('sys_db_object')
            if (refTable && target.get('name', refTable)) {
                api.upsertNode(target, { name: refTable, type: 'table' })   // Ziel-Node ohne Felder
                api.upsertLink(fields, { from: table, to: target, fromEntry: fields, type: 'reference' })
            }
        }
        return run.finish({ removeStale: true })
    } catch (e) {
        gs.error('MyGraph sync of ' + tableName + ' aborted, nothing removed: ' + e.message)
        return null
    }
}

var api = new x_894404_mygraph.MyGraphAPI('x_acme_mgtables')
api.ensureNodeType('table', { label: 'Table' })
api.ensureEntryType('field', { label: 'Field' })
api.ensureLinkType('reference', { label: 'Reference', target_arrow: 'arrow' })
syncTable(api, 'incident')
```

### 7.2 Voller Sync

```js
var api = new x_894404_mygraph.MyGraphAPI('x_acme_mgtables')

api.ensureNodeType('table', { label: 'Table', shape: 'rectangle', background_color: '#e8f0fe' })
api.ensureEntryType('field', { label: 'Field' })
api.ensureLinkType('reference', { label: 'Reference', target_arrow: 'arrow' })

var run = api.beginSync()
try {
    var tables = new GlideRecord('sys_db_object')
    tables.addQuery('name', 'STARTSWITH', 'x_acme_')
    tables.query()
    while (tables.next()) {
        api.upsertNode(tables, { name: tables.getValue('name'), type: 'table' })

        var fields = new GlideRecord('sys_dictionary')
        fields.addQuery('name', tables.getValue('name'))
        fields.addNotNullQuery('element')
        fields.query()
        var order = 10
        while (fields.next()) {
            api.upsertEntry(tables, fields, { name: fields.getValue('element'), type: 'field', order: order })
            order += 10

            var refTable = fields.getValue('reference')
            if (refTable) {
                var target = new GlideRecord('sys_db_object')
                if (target.get('name', refTable)) {
                    api.upsertNode(target, { name: refTable, type: 'table' })
                    api.upsertLink(fields, { from: tables, to: target, fromEntry: fields, type: 'reference' })
                }
            }
        }
    }
    gs.info('MyGraph sync: ' + JSON.stringify(run.finish({ removeStale: true })))
} catch (e) {
    gs.error('MyGraph sync aborted, nothing removed: ' + e.message)
}
```

## 8. Lesender Zugriff

Andere Scopes dürfen alle MyGraph-Tabellen lesen (mit Lese-Privileg, siehe 2.3). Relevante Felder für Erweiterungen auf Node, Node Entry und Link:

| Feld | Inhalt |
|---|---|
| `provider` | Provider-Kennung; leer = manuell |
| `source_table`, `source_id` | Original |
| `last_synced` | Startzeit des letzten Laufs, der den Record geliefert hat |
| `sync_run` | ID dieses Laufs |

Auf den Typ-Tabellen: `provider`, `key`. Vollständiges Modell: [`MYGRAPH_SCHEMA.md`](MYGRAPH_SCHEMA.md).

## 9. Kompatibilität

- `api.version` nennt die API-Version (aktuell `'1.1'`).
- 1.1: Sync pro Node (`beginSync({ node })`).
- Innerhalb der Hauptversion 1 bleiben Methoden, Parameter, Rückgaben und das beschriebene Verhalten **rückwärtskompatibel**. Neue Methoden oder optionale Parameter können hinzukommen.
- Inkompatible Änderungen gibt es nur mit einer neuen Hauptversion; sie werden in diesem Dokument angekündigt.
