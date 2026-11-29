# MyGraph – Datenmodell (für Apps, die MyGraph-Tabellen befüllen)

Quelle: App **MyGraph**, Scope `x_894404_mygraph` (Scope-sys_id `548d8f3c937cd3507f30f889dd03d6e4`), Version 1.2.0.
Definitionen liegen in `src/fluent/generated/data/table/*.now.ts` des MyGraph-Projekts.

## Überblick

```
node_type ◄──type── node ◄──node── node_entry ──type──► entry_type
                     ▲ ▲                ▲ ▲
              source │ │ target  source_entry │ target_entry
                     │ │                │ │
                     └─┴──── link ──────┴─┘
                              │
                              └─type──► link_type

graph  (Ansicht: Filter, Detailfelder, Knotenpositionen – referenziert Nodes nur per sys_id im JSON)
```

**Befüllungsreihenfolge:** 1. Typen (`node_type`, `entry_type`, `link_type`) → 2. `node` → 3. `node_entry` → 4. `link` → 5. optional `graph`.

Alle Tabellen haben `display = name`, sind auditiert und haben die Standardfelder (`sys_id`, `sys_created_on`, …).

---

## x_894404_mygraph_node_type — Node Type

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(100) | ja | | Anzeigename (nicht mehr unique, siehe key) |
| shape | Choice | | `rectangle` | `rectangle`, `rounded_rectangle`, `ellipse`, `diamond`, `hexagon`, `parallelogram` |
| background_color | Color (String 40) | | `#e8f0fe` | Hex-Farbe |
| text_style | Choice | | `bold` | `normal`, `bold`, `italic`, `bold_italic`, `uppercase`, `bold_uppercase` |
| provider | String(100) | | | Erweiterung, die den Typ über `MyGraphAPI` angelegt hat; leer = manuell |
| key | String(100) | | | technischer Schlüssel; **unique je provider** (Business Rule). Manuelle Typen: = name |

## x_894404_mygraph_entry_type — Node Entry Type

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(100) | ja | | Anzeigename (nicht mehr unique, siehe key) |
| shape | Choice | | `rectangle` | wie node_type.shape |
| background_color | Color (String 40) | | `#ffffff` | Hex-Farbe |
| text_style | Choice | | `normal` | wie node_type.text_style |
| provider | String(100) | | | Erweiterung, die den Typ über `MyGraphAPI` angelegt hat; leer = manuell |
| key | String(100) | | | technischer Schlüssel; **unique je provider** (Business Rule). Manuelle Typen: = name |

## x_894404_mygraph_link_type — Link Type

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(100) | ja | | Anzeigename (nicht mehr unique, siehe key) |
| line_style | Choice | | `solid` | `solid`, `dashed`, `dotted`, `dash_dot`, `double` |
| source_arrow | Choice | | `none` | `none`, `arrow`, `open_arrow`, `circle`, `hollow_circle`, `diamond`, `hollow_diamond`, `bar` |
| target_arrow | Choice | | `arrow` | wie source_arrow |
| provider | String(100) | | | Erweiterung, die den Typ über `MyGraphAPI` angelegt hat; leer = manuell |
| key | String(100) | | | technischer Schlüssel; **unique je provider** (Business Rule). Manuelle Typen: = name |

## x_894404_mygraph_node — Node

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(160) | | | Anzeigewert |
| type | Reference → `x_894404_mygraph_node_type` | ja | | cascade: **restrict** (Typ nicht löschbar, solange benutzt) |
| description | String(1000) | | | |
| tags | List → `label` | | | kommaseparierte sys_ids aus Tabelle `label` |
| provider | String(100) | | | Erweiterung, die den Record über `MyGraphAPI` angelegt hat; leer = manuell. Schreibgeschützt im Formular |
| source_table | Table Name | | | Tabelle des Originals (über `MyGraphAPI`) |
| source_id | String(32) | | | sys_id des Originals (über `MyGraphAPI`) |
| last_synced | Date/Time | | | Start des letzten Sync-Laufs, der den Record berührt hat |
| sync_run | String(32) | | | ID des letzten Sync-Laufs; entscheidet beim Aufräumen |

Indizes: `type`, (`provider`, `source_table`, `source_id`).

## x_894404_mygraph_node_entry — Node Entry (Zeile innerhalb eines Nodes)

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(160) | | | Anzeigewert |
| node | Reference → `x_894404_mygraph_node` | ja | | cascade: **delete** (Entry wird mit Node gelöscht) |
| type | Reference → `x_894404_mygraph_entry_type` | ja | | cascade: restrict |
| order | Integer | | `100` | Sortierung innerhalb des Nodes |
| description | String(1000) | | | |
| tags | List → `label` | | | |
| provider | String(100) | | | Erweiterung, die den Record über `MyGraphAPI` angelegt hat; leer = manuell. Schreibgeschützt im Formular |
| source_table | Table Name | | | Tabelle des Originals (über `MyGraphAPI`) |
| source_id | String(32) | | | sys_id des Originals (über `MyGraphAPI`) |
| last_synced | Date/Time | | | Start des letzten Sync-Laufs, der den Record berührt hat |
| sync_run | String(32) | | | ID des letzten Sync-Laufs; entscheidet beim Aufräumen |

Indizes: (`node`, `order`), `type`, (`provider`, `source_table`, `source_id`).

## x_894404_mygraph_link — Link (Kante)

| Feld | Typ | Pflicht | Default | Hinweise |
|---|---|---|---|---|
| name | String(160) | | | Anzeigewert |
| source | Reference → `x_894404_mygraph_node` | ja | | cascade: **delete** |
| target | Reference → `x_894404_mygraph_node` | ja | | cascade: **delete** |
| source_entry | Reference → `x_894404_mygraph_node_entry` | | | optional; **muss ein Entry von `source` sein**; cascade: clear |
| target_entry | Reference → `x_894404_mygraph_node_entry` | | | optional; **muss ein Entry von `target` sein**; cascade: clear |
| type | Reference → `x_894404_mygraph_link_type` | ja | | cascade: restrict |
| description | String(1000) | | | |
| tags | List → `label` | | | |
| provider | String(100) | | | Erweiterung, die den Record über `MyGraphAPI` angelegt hat; leer = manuell. Schreibgeschützt im Formular |
| source_table | Table Name | | | Tabelle des Originals (über `MyGraphAPI`) |
| source_id | String(32) | | | sys_id des Originals (über `MyGraphAPI`) |
| last_synced | Date/Time | | | Start des letzten Sync-Laufs, der den Record berührt hat |
| sync_run | String(32) | | | ID des letzten Sync-Laufs; entscheidet beim Aufräumen |

Die Regel „Entry gehört zum Node" ist nur als Reference-Qualifier (UI) umgesetzt, **nicht serverseitig** – ein Import-Skript muss sie selbst einhalten.

## x_894404_mygraph_graph — Graph (gespeicherte Ansicht)

| Feld | Typ | Pflicht | Hinweise |
|---|---|---|---|
| name | String(160) | ja | |
| filter_nodes | Conditions (auf node) | | encoded query; rein visueller Filter |
| filter_node_entries | Conditions (auf node_entry) | | encoded query |
| filter_links | Conditions (auf link) | | encoded query |
| detail_fields_node | Field List (node) | | kommaseparierte Feldnamen; leer = Standard |
| detail_fields_entry | Field List (node_entry) | | dito |
| detail_fields_link | Field List (link) | | dito |
| node_positions | JSON(65000) | | `[{ "node": "<sys_id>", "x": 0, "y": 0 }]` |

Ein Graph zeigt alle Nodes, die `filter_nodes` erfüllen (kein expliziter Node-Bezug außer den Positionen). Nodes ohne Position werden automatisch angeordnet.

---

## Wichtig für eine zweite App (anderer Scope)

**Empfohlen:** Befüllen über die öffentliche API `x_894404_mygraph.MyGraphAPI` (Rolle `x_894404_mygraph.integration`), siehe [`MYGRAPH_API_REFERENCE.md`](MYGRAPH_API_REFERENCE.md). Sie übernimmt Idempotenz, Herkunft, Aufräumen und die Prüfung „Entry gehört zum Node“. Andere Scopes dürfen die Tabellen nur noch lesen; Schreiben geht ausschließlich über die API.

1. **Application Access:** Alle MyGraph-Tabellen erlauben anderen Scopes nur **Lesen** (`actions: { read: true, create: false, update: false, delete: false }`). Schreiben: über `MyGraphAPI`.
2. **Cross-Scope-Privilegien:** Die befüllende App braucht ggf. ein Privileg zum Ausführen von `x_894404_mygraph.MyGraphAPI` und, wenn sie direkt liest, Lese-Privilegien für die MyGraph-Tabellen.
3. **Rollen/ACLs:** Für die API braucht der ausführende Benutzer die Rolle `x_894404_mygraph.integration` (bzw. admin). Wer die Tabellen direkt liest, unterliegt deren ACLs (angelegt mit `createAccessControls: true`) und braucht die dazugehörige Rolle.
4. **Idempotenz:** Typen über `provider` + `key` suchen statt blind anlegen (manuelle Typen: `provider` leer, `key` = `name`). Nodes/Entries/Links haben den fachlichen Schlüssel `provider` + `source_table` + `source_id`.
5. **Löschverhalten:** Node löschen → seine Entries und alle Links mit diesem Node als source/target werden mitgelöscht; Entry löschen → `source_entry`/`target_entry` in Links wird geleert. Typen können nicht gelöscht werden, solange sie referenziert sind.
