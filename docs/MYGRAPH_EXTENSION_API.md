# MyGraph – Erweiterungskonzept & öffentliche API

Status: **implementiert** (API-Version 1.1), einschließlich der Reduktion auf Leserechte (Abschnitt 5).
Code: `src/fluent/extension-api/` (`MyGraphAPI.server.js`, `MyGraphTypeRules.server.js`, Rolle, Business Rules).
Bezieht sich auf das Datenmodell in [`MYGRAPH_SCHEMA.md`](MYGRAPH_SCHEMA.md).
Schnittstellenbeschreibung für Erweiterungen: [`MYGRAPH_API_REFERENCE.md`](MYGRAPH_API_REFERENCE.md). Dieses Dokument beschreibt Konzept und Design der Basis.

## 1. Zielbild

MyGraph bleibt eine **fachneutrale Basis** (Nodes, Node Entries, Links, Typen, Graph-Ansichten, Canvas).
Konkrete Anwendungsfälle werden als **eigene Scoped Apps** („Erweiterungen“) umgesetzt, die MyGraph über eine öffentliche API befüllen, z. B.:

- **Tabellen-Graph:** Tabellen als Nodes, Felder als Entries, Referenzen/Vererbung als Links; später UI Actions, Business Rules, Script Includes, …
- **Incident & Knowledge:** Incidents und Knowledge-Artikel als Nodes, Verknüpfungen (`m2m_kb_task`) als Links.

Die Basis erhält dafür nur generische Ergänzungen:

1. **Herkunftsfelder** auf Node, Node Entry und Link (Abschnitt 2)
2. **Provider + Key** auf den Typ-Tabellen (Abschnitt 3)
3. die **öffentliche API** `MyGraphAPI` (Abschnitt 4)
4. **nur Leserechte** für andere Scopes auf den Tabellen (Abschnitt 5)

## 2. Herkunftsfelder

Neu auf `x_894404_mygraph_node`, `x_894404_mygraph_node_entry`, `x_894404_mygraph_link`:

| Feld | Typ | Bedeutung |
|---|---|---|
| `provider` | String(100) | Kennung der erzeugenden Erweiterung (deren Scope, z. B. `x_894404_mgtables`). **Leer = manuell angelegt.** |
| `source_table` | Table Name | Tabelle des Originals, z. B. `sys_db_object`, `sys_dictionary`, `incident` |
| `source_id` | String(32) | sys_id des Originals |
| `last_synced` | Date/Time | Startzeit des letzten Sync-Laufs, der den Record berührt hat (Information) |
| `sync_run` | String(32) | ID des letzten Sync-Laufs, der den Record berührt hat; entscheidet beim Aufräumen |

Fachlicher Schlüssel: `provider` + `source_table` + `source_id`, pro Provider höchstens ein Record je Original. Der Datenbank-Index darauf ist **nicht unique** (manuelle Records haben leere Werte); die Eindeutigkeit stellt `MyGraphAPI` sicher. Die Felder sind im Formular schreibgeschützt.

**Verwendung:**

- **Upsert:** Suche über den fachlichen Schlüssel, dann aktualisieren oder anlegen, keine Duplikate.
- **Aufräumen:** Records des Providers, deren `sync_run` nicht die ID des aktuellen Laufs ist, werden gelöscht. Die Lauf-ID statt der Zeit entscheidet, weil `last_synced` nur sekundengenau ist.
- **Navigation:** Das Details-Panel bietet generisch „Original öffnen“ (`/<source_table>.do?sys_id=<source_id>`).
- **Deinstallation:** Alle Records mit `provider = <scope>` lassen sich gezielt entfernen.

**Beispiele:**

| MyGraph | provider | source_table | source_id |
|---|---|---|---|
| Node „incident“ | x_…_mgtables | sys_db_object | sys_id der Tabelle |
| Entry „caller_id“ | x_…_mgtables | sys_dictionary | sys_id des Feldes |
| Link caller_id → sys_user | x_…_mgtables | sys_dictionary | sys_id des Reference-Feldes |
| Link Incident → KB | x_…_mgitsm | m2m_kb_task | sys_id des Verknüpfungs-Records |

Links ohne eigenen Quell-Record (z. B. *extends* aus `sys_db_object.super_class`) verweisen auf den Record, aus dem sie abgeleitet sind. Falls je Quell-Record mehrere Links nötig werden, wird ein frei wählbarer `source_key` ergänzt (bei Bedarf entscheiden).

## 3. Typen: Provider + Key

Neu auf `x_894404_mygraph_node_type`, `x_894404_mygraph_entry_type`, `x_894404_mygraph_link_type`:

| Feld | Typ | Bedeutung |
|---|---|---|
| `provider` | String(100) | Erzeugende Erweiterung; leer = manuell |
| `key` | String(100) | Technischer Schlüssel innerhalb des Providers |

- **Eindeutig** ist `provider` + `key` (Business Rule „MyGraph: type key“ auf allen drei Typ-Tabellen, Script Include `MyGraphTypeRules`). `name` ist nicht mehr unique, nur noch Anzeige; zwei Erweiterungen dürfen beide einen Typ „Table“ haben. Der Datenbank-Index auf `provider` + `key` ist nicht unique.
- **Manuelle Typen** (`provider` leer): `key` wird bei jedem Speichern aus `name` gesetzt. Damit bleiben Namen manueller Typen wie bisher eindeutig.
- **Migration:** bestehende Typen haben `provider` = leer und bekommen `key` = `name` beim nächsten Speichern. Bis dahin vergleicht die Business Rule Typen ohne `key` über ihren Namen.
- **UI:** Die Typ-Auswahl in den Filtern zeigt bei Provider-Typen den Provider in Klammern, damit gleichnamige Typen unterscheidbar sind.

## 4. Öffentliche API: `x_894404_mygraph.MyGraphAPI`

Eigenes Script Include, zugänglich aus allen Scopes, getrennt vom internen `MyGraphService` (Canvas). Eine Instanz ist immer an **einen Provider** gebunden. Sie kann nur dessen Records ändern oder löschen; manuelle und fremde Records bleiben unberührt.

```js
var api = new x_894404_mygraph.MyGraphAPI('x_894404_mgtables');
```

Parameterkonventionen:

- `source`: `{ table: '<tabelle>', id: '<sys_id>' }` oder ein GlideRecord
- `node` / `entry`: sys_id oder `source`-Objekt (wird innerhalb des Providers aufgelöst)
- `type`: Typ-`key` des Providers (nicht die sys_id)

### 4.1 Typen

```js
api.ensureNodeType(key, { label, shape, background_color, text_style })    // → sys_id
api.ensureEntryType(key, { label, shape, background_color, text_style })   // → sys_id
api.ensureLinkType(key, { label, line_style, source_arrow, target_arrow }) // → sys_id
```

Sucht über `provider` + `key`, legt an oder aktualisiert.

### 4.2 Nodes, Entries, Links

```js
api.upsertNode(source, { name, type, description })                 // → sys_id
api.upsertEntry(node, source, { name, type, order, description })   // → sys_id
api.upsertLink(source, {
    from, to,                 // node
    fromEntry, toEntry,       // optional, entry
    type, name, description
})                                                                   // → sys_id
```

- Aktualisiert **nur die übergebenen Felder** (`null`/`undefined` = unverändert). `tags` gehören dem Nutzer und werden von der API nicht verändert.
- Texte werden auf die Feldlänge gekürzt (`name` 160, `description` 1000, Typ-`label` 100).
- `node`, `from`, `to`, `fromEntry`, `toEntry` akzeptieren eine sys_id (auch manueller Records), einen GlideRecord der MyGraph-Tabelle oder eine `source` (bzw. den Original-GlideRecord) eines Records desselben Providers.
- Bei `upsertLink` beschreiben `from`/`to`/`fromEntry`/`toEntry` die Kante immer vollständig: Fehlt `fromEntry`/`toEntry`, endet der Link am Node-Rand. `from` und `to` sind Pflicht.
- `upsertEntry` hängt einen Entry bei geändertem Node um.
- `upsertLink` **prüft serverseitig**, dass `fromEntry` zu `from` und `toEntry` zu `to` gehört (heute nur per Reference-Qualifier in der UI).

### 4.3 Sync-Lauf (voll oder pro Node)

```js
var run = api.beginSync();
// … upsert* …
var result = run.finish({ removeStale: true });
// → { created: 12, updated: 40, unchanged: 300, removed: 3 }
```

- Jedes Upsert im Lauf setzt `sync_run` auf die ID des Laufs (GUID) und `last_synced` auf dessen Startzeit.
- `finish({ removeStale: true })` löscht alle Records des Providers, die im Lauf nicht berührt wurden, in der Reihenfolge Links, Entries, Nodes.
- **Voller Sync** (`beginSync()`): Eine Erweiterung liefert bei jedem Lauf ihren gesamten Umfang. Was nicht geliefert wird, wird entfernt, auch wenn sich nur die Eingrenzung der Erweiterung geändert hat.
- **Sync pro Node** (`beginSync({ node })`, ab 1.1, Entscheidung vom 2026-11-29): Erweiterungen sollen auch einzelne Records bzw. einzelne Nodes ergänzen und aktualisieren können („Expand on demand“). Ein Node-Lauf räumt nur nicht gelieferte Entries dieses Nodes und von ihm ausgehende Links auf; der Node selbst, eingehende Links und alles andere bleiben. Upserts ohne Lauf löschen nie etwas.
- Ein voller Sync mit `removeStale` entfernt auch einzeln oder pro Node ergänzte Records; Erweiterungen wählen daher eine Arbeitsweise.
- Große Läufe gehören in einen Hintergrundjob der Erweiterung (Scheduled Job / „Jetzt synchronisieren“).

### 4.4 Abfragen & Löschen

```js
api.findNode(source)         // → sys_id | null
api.findEntry(source)        // → sys_id | null
api.findLink(source)         // → sys_id | null
api.removeBySource(source)   // → boolean; entfernt Link, Entry und Node dieses Providers zu dieser Quelle
api.removeAll()              // → Anzahl; alle Links, Entries, Nodes dieses Providers und seine nicht mehr benutzten Typen
```

### 4.5 Allgemeines Verhalten

- **Fehler:** Ungültige Eingaben (unbekannter Typ-`key`, fehlender Node, Entry gehört nicht zum Node, leerer Provider) werfen eine Exception mit klarer Meldung. Keine stillen Teilerfolge.
- **Rückgaben:** nur sys_ids bzw. Zählwerte, keine GlideRecords.
- **Performance:** Typ- und Node-Nachschläge werden innerhalb einer Instanz gecacht.
- **Berechtigung:** Die API arbeitet im MyGraph-Scope; Erweiterungen benötigen nur das Recht, das Script Include aufzurufen (siehe Abschnitt 5).
- **Versionierung:** `api.version` (z. B. `'1.0'`). Neue Methoden sind erlaubt; bestehende Signaturen bleiben rückwärtskompatibel.

## 5. Zugriffsrechte

Schreibzugriffe aus anderen Scopes laufen ausschließlich über `MyGraphAPI`. Die Tabellenrechte für andere Scopes werden daher auf **Lesen** reduziert.

- **Application Access** aller MyGraph-Tabellen: `actions: { read: true, create: false, update: false, delete: false }`.
  Die API ist ein Script Include im MyGraph-Scope; ihre GlideRecord-Zugriffe sind davon nicht betroffen.
- **Folge:** Die Regeln der API (Provider-Isolation, Entry gehört zum Node, Typ-Eindeutigkeit) können nicht per direktem GlideRecord umgangen werden, auch nicht aus dem Global-Scope (Hintergrundskripte, Fix Scripts).
- **Lesen bleibt erlaubt**, damit Erweiterungen eigene Auswertungen, Reports oder Oberflächen auf MyGraph-Daten bauen können.
- **API-Aufruf:** `MyGraphAPI` ist „Accessible from: All application scopes“. Je nach Runtime-Access-Tracking der Instanz benötigt die Erweiterung ein Cross-Scope-Privileg zum Ausführen des Script Includes.
- **Rollenprüfung in der API:** GlideRecord im Script Include wertet keine Tabellen-ACLs aus. Der Konstruktor prüft deshalb `gs.hasRole('x_894404_mygraph.integration')` und wirft sonst eine Exception. Admins bestehen die Prüfung immer.
- **Unverändert:** Benutzer-ACLs (UI) und Web-Service-Zugriff (`allowWebServiceAccess`) werden separat geregelt.
- **Umgesetzt:** Es gab keine bestehenden Importe; die Schreibrechte wurden direkt nach Einführung der API entfernt.

## 6. Manuelle Ergänzungen

- Nutzer dürfen synchronisierte Nodes ergänzen (eigene Entries, eigene Links, Tags, Positionen). Diese Records haben `provider` = leer und werden vom Aufräumen **nie** angefasst.
- Löscht ein Sync einen Node (Original entfernt), werden über die bestehenden Cascade-Regeln auch daran hängende manuelle Entries und Links gelöscht. Das ist beabsichtigt.
- Felder, die die Erweiterung verwaltet (Name, Typ, Beschreibung), werden beim nächsten Sync überschrieben. Nutzerfelder (Tags, Positionen) bleiben erhalten.

## 7. Beispiel: Tabellen-Graph (vereinfacht)

```js
var api = new x_894404_mygraph.MyGraphAPI('x_894404_mgtables');
api.ensureNodeType('table', { label: 'Table', shape: 'rectangle' });
api.ensureEntryType('field', { label: 'Field' });
api.ensureLinkType('reference', { label: 'Reference', target_arrow: 'arrow' });

var run = api.beginSync();
// für jede Tabelle im Zielumfang:
api.upsertNode(tableGr, { name: tableGr.getValue('name'), type: 'table' });
// für jedes Feld der Tabelle:
api.upsertEntry(tableGr, fieldGr, { name: fieldGr.getValue('element'), type: 'field' });
// für jedes Reference-Feld:
api.upsertLink(fieldGr, { from: tableGr, to: refTableGr, fromEntry: fieldGr, type: 'reference' });
run.finish({ removeStale: true });
```

## 8. Hinweise für Erweiterungen

- Jede Erweiterung ist ein eigenes SDK-Projekt mit Abhängigkeit auf `x_894404_mygraph`.
- Als Provider-Kennung den eigenen Scope-Namen verwenden.
- Bei Deinstallation `api.removeAll()` aufrufen; erzeugte Typen werden über `provider` identifiziert.

## 9. Offene Punkte

- `source_key` für mehrere Links je Quell-Record: erst bei Bedarf.
- Erweiterungsspezifische Aktionen im Canvas (über „Original öffnen“ hinaus): später.
