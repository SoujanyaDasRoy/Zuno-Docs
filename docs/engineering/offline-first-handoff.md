# Zuno Docs — Offline-First Sync, Collaboration & Reuse Audit

**Prepared:** 28 December 2026  
**Audience:** Antigravity / engineering architecture review  
**Purpose:** Inspect the existing Zuno repository and update its architecture and backend plan using the decisions, reuse candidates, unresolved work, and validation gates in this document.

> **Important:** This is an architecture handoff and research-backed proposal, not authorization to install every package or begin a large implementation. Inspect the current repository, existing editor, storage model, dependencies, and project instructions first. Resolve compatibility questions with small proof-of-concepts before changing production architecture.

---

## 1. Executive summary

Zuno's target capability is **offline-first, multi-device document synchronization through ordinary user-owned cloud storage**, with optional multi-account collaboration, and without a central Zuno server holding or merging document copies.

The working technology direction is:

- **Automerge 3 + Automerge Repo 3 + Subduction** as the preferred document/change-history/synchronization foundation.
- **ProseMirror** (and Tiptap only if it matches the existing editor and schema needs) for the editor layer.
- **IndexedDB through Automerge Repo's Subduction storage adapter** for browser-local persistence.
- Existing ProseMirror change-tracking/diff packages for as much authorship and review UI as can safely be reused.
- Provider APIs and possibly RxDB's Drive/OneDrive replication as transport candidates, but **no cloud transport choice is approved yet**.
- **Keyhive** as the long-term access-control/encryption candidate, but it is currently alpha and must not be treated as production-ready.
- Existing testing tools (Vitest, fast-check, Playwright, MSW) plus Automerge's in-memory adapter; Zuno writes test scenarios and invariants, not a new testing framework.

**Do not add Yjs alongside Automerge.** They are competing CRDT/document engines. Reuse ideas and editor tooling from the Yjs ecosystem where useful, but keep one authoritative CRDT model.

### The guiding principle

> Reuse the mature primitives. Build only the Zuno-specific policies, adapters, product experience, and tests that cannot safely be reused.

The design must not accidentally introduce a second source of truth, a duplicate history engine, a second CRDT, or a Zuno server that becomes the document merge authority.

---

## 2. Product requirements and non-negotiable invariants

### 2.1 Product requirements

1. A user can edit a document on multiple devices while all devices are offline.
2. Each device persists edits locally before reporting them as saved.
3. When devices reconnect, changes are transported through the user's selected cloud storage (Google Drive, OneDrive, Dropbox, etc.).
4. The cloud provider is a file transport/storage service, not a rich-document database and not the merge authority.
5. A document may be shared with multiple accounts. For this to work through ordinary cloud storage, those accounts must have access to a common synchronization location or another explicit relay mechanism.
6. Safe concurrent edits should converge automatically.
7. Ambiguous concurrent edits must retain all meaningful alternatives and be presented for human resolution; no silent last-write-wins policy for document content.
8. A user can inspect who authored or changed a text range/block, subject to the available provenance data.
9. Conflict resolution is itself a new durable change; it must not erase the source alternatives/history.
10. The format must support future Zuno features and schema evolution without making the entire product permanently dependent on one CRDT's internal representation.

### 2.2 Required invariants

- **No acknowledged local edit is silently discarded.**
- **No cloud upload is considered published until it is complete and verifiable.**
- **Duplicate deliveries are harmless.**
- **Out-of-order deliveries do not corrupt document state.**
- **Wall-clock timestamps do not choose conflict winners.**
- **A deleted or edited contribution remains recoverable for the documented retention period.**
- **A merge must be deterministic for the same input history.**
- **Unsupported document/schema versions are rejected or handled through an explicit migration path, never partially interpreted.**
- **The editor must remain usable while the sync worker is busy or disconnected.**
- **“Saved locally”, “uploaded”, “downloaded”, “merged”, and “fully synchronized” are distinct states in the UI.**

### 2.3 Synchronization modes

The first target is **asynchronous synchronization**:

- Offline changes remain on the device.
- When connectivity returns, the device exchanges changes through cloud storage.
- Another device receives them when it next synchronizes.

This is not guaranteed real-time collaboration. Live presence/cursors and near-real-time collaboration may be added later through an additional transport, but must not be required for the offline-first data model.

---

## 3. Architecture decisions (working decisions)

### ADR-001 — Use one CRDT engine: Automerge

**Decision:** Prefer Automerge 3 / Automerge Repo 3 as the document engine. Do not use Yjs and Automerge together.

**Why:** Automerge's change graph/history, rich-text primitives, conflict inspection, Repo storage/network abstractions, and local-first orientation align well with Zuno's requirements.

**Trade-off:** Yjs has a broader and more established collaborative-editor/provider ecosystem. Choosing Automerge likely means more editor-adapter and integration validation, not that we must recreate the CRDT or synchronization protocol.

**Status:** Preferred direction; final implementation commitment is gated by the proof-of-concept tests in Section 12.

### ADR-002 — Use Automerge Repo 3 and Subduction; do not duplicate its internals

Automerge Repo 3 is built around Subduction and Sedimentree. Repo/Subduction already provides document repository management, commit/fragment storage, sync protocol machinery, and pluggable storage/network adapters.

**Do not independently build** a second CRDT log, version vector system, commit graph, snapshot/compaction engine, or CRDT synchronization protocol without first proving the existing Automerge components cannot meet a specific requirement.

### ADR-003 — Local persistence is the local source of truth

Use the official Subduction IndexedDB storage adapter for browser persistence, subject to testing against the exact package versions and current app architecture.

The user's cloud folder is **not** the local database. Do not implement a cloud folder as a Subduction `StorageAdapter` unless its required consistency and atomicity contract can actually be met.

### ADR-004 — Cloud storage is a transport/relay, not a transactional database

Google Drive, OneDrive, and Dropbox expose file APIs and change/listing mechanisms, but do not provide the transactional database semantics required by Subduction's storage adapter.

Investigate a custom Subduction `NetworkAdapter` / transport that exchanges durable synchronization messages through provider-backed mailboxes. This is a proof-of-concept, not yet an approved design.

### ADR-005 — Keep the Zuno document specification independent

Define a versioned Zuno document schema and map it to Automerge/ProseMirror. The schema must not be identical to an opaque library-specific encoding. Maintain import/export and migration paths.

### ADR-006 — Human conflict review is a Zuno policy, not a CRDT feature

Automerge's convergence and `getConflicts()` are not equivalent to semantic conflict classification for every sentence or structural edit. Reuse existing diff/change-tracking tools, but implement Zuno's policy for when a human must review competing edits.

### ADR-007 — No central Zuno document/merge server in the initial architecture

The client persists and merges locally. Cloud provider APIs carry the synchronization data. A backend may still be used for non-document services if product requirements need it, but it must not become the authoritative document store or merge authority.

---

## 4. Proposed architecture

```text
                         ZUNO CLIENT
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  ProseMirror editor + Zuno editor extensions                     │
│                 │                                               │
│                 ▼                                               │
│  Automerge ProseMirror adapter (compatibility must be proven)    │
│                 │                                               │
│                 ▼                                               │
│  Automerge document + Automerge Repo 3                           │
│       │                  │                    │                 │
│       │                  │                    │                 │
│       ▼                  ▼                    ▼                 │
│  IndexedDB         Author/provenance      Zuno review policy     │
│  local store       mapping/index          and conflict UI       │
│       │                                       │                 │
│       └──────────────────┬────────────────────┘                 │
│                          ▼                                      │
│             Subduction sync protocol                             │
│                          │                                      │
│             Zuno cloud transport adapter                         │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                           ▼
          User-owned cloud provider shared folder
             ┌─────────────┼──────────────┐
             ▼             ▼              ▼
         Google Drive   OneDrive       Dropbox
```

### Responsibility boundaries

| Layer | Primary responsibility | Reuse/build decision |
|---|---|---|
| Editor | Editing UX, selections, block structure | Reuse ProseMirror; evaluate Tiptap only if appropriate |
| CRDT | Concurrent document state | Reuse Automerge |
| Repository/sync protocol | Document lifecycle, sync protocol, commit/fragment persistence | Reuse Automerge Repo 3 / Subduction |
| Local persistence | Browser durability | Reuse official IndexedDB adapter |
| Editor binding | ProseMirror ↔ Automerge model conversion | Reuse `@automerge/prosemirror`; validate/extend only where necessary |
| Attribution | Change author and range attribution | Reuse Automerge author metadata and track-changes tooling; build mapping |
| Conflict policy | Decide safe auto-merge vs human review | Zuno-specific logic, reuse diff primitives |
| Review UI | Display alternatives and accept/reject/custom resolution | Reuse track-changes engine where compatible; build Zuno UX |
| Cloud provider API | Auth, list, upload, download, change cursors | Reuse official SDKs/APIs and evaluate RxDB plugin |
| Cloud mailbox adapter | Bridge provider files to Subduction transport | Likely custom adapter; prototype before committing |
| Permissions/encryption | Document membership and encryption | Evaluate Keyhive; do not ship alpha without security review |
| Schema and migrations | Stable Zuno format | Reuse ProseMirror schema + Zod + optional migration helper; define Zuno types/rules |
| Testing | Test runner/property testing/browser automation | Reuse established tools; write Zuno scenarios/invariants |

---

## 5. Reuse audit: existing projects and how to use them

The classifications below are deliberate:

- **REUSE:** Existing component is a strong fit for the stated responsibility.
- **ADAPT:** Existing component covers much of the problem but needs a Zuno adapter or integration.
- **POC ONLY:** Promising, but maturity or semantic compatibility is not sufficient for production commitment.
- **BUILD:** No suitably complete reusable solution was identified for Zuno's exact requirement.
- **DEFER:** Do not make this a first-release dependency.

### 5.1 Document engine, history and repository

#### Reuse: Automerge 3.6 + Automerge Repo 3.0 + Subduction

References:
- [Automerge December 2026 release update](https://automerge.org/blog/2026-december/)
- [Automerge Repo concepts](https://automerge.org/docs/tutorial/concepts/)
- [Subduction overview](https://automerge.org/docs/reference/subduction/)
- [Subduction storage adapters](https://automerge.org/docs/reference/subduction/storage/)
- [Subduction networking and custom adapters](https://automerge.org/docs/reference/subduction/networking/)
- [Repo 2 → Repo 3 migration guide](https://automerge.org/docs/guides/migrating-from-automerge-repo-2-to-automerge-repo-3/)

As of the 28 December 2026 research check:
- Automerge 3.6 is released.
- Automerge Repo 3.0 was announced as released in December 2026.
- Repo 3 uses Subduction and Sedimentree.
- Subduction supports pluggable storage and network adapters.
- Built-in adapters include IndexedDB storage, WebSocket networking, and MessageChannel networking (check exact package compatibility/version before installing).

**Use:** The Automerge document engine, change history, repository, Subduction sync protocol and official local storage adapter.

**Do not build:** A custom CRDT, separate commit graph, generic history engine, duplicate compaction/snapshot engine, or second CRDT sync protocol.

### 5.2 Rich-text editor integration

#### Adapt: `@automerge/prosemirror`

Reference: [Automerge ProseMirror adapter](https://github.com/automerge/automerge-prosemirror)

The adapter has a `SchemaAdapter` that maps ProseMirror node/mark schema to Automerge block markers and marks. It is the first integration to test.

**Important risk:** Do not assume every ProseMirror/Tiptap extension works with the Automerge adapter. Confirm support for Zuno's document elements. Tables, nested lists, embeds, math, custom nodes, split/join operations, undo/redo, selections and concurrent structural edits need explicit tests.

**Use:** The adapter if it passes the Zuno schema proof-of-concept. Extend only for unsupported Zuno structures.

**Do not build:** A completely new editor binding before testing the existing adapter.

### 5.3 User attribution and change tracking

#### Reuse: Automerge author metadata

Reference: [Automerge 3.5 release notes](https://github.com/automerge/automerge/releases)

Automerge added author metadata to changes in 3.5. The author value is opaque to Automerge and can be retrieved from change history using `getAuthor` and `getAuthors`.

**Use:** Store a stable, non-PII Zuno actor/account reference as Automerge author metadata, with a separate device identity. Use unique Automerge actor identities for independent concurrent writers; do not reuse one Automerge actor/client identity across concurrently editing processes.

**Limit:** Change-level author metadata does not automatically give us an exact rendered author attribution for every character range after all editor transformations. It is provenance input, not a complete UI.

#### Adapt: `@manuscripts/track-changes-plugin`

References:
- [GitHub repository](https://github.com/Atypon-OpenSource/manuscripts-track-changes-plugin)
- [npm package](https://www.npmjs.com/package/@manuscripts/track-changes-plugin)

This ProseMirror plugin tracks insertions/deletions of text and nodes, node attribute changes, supports accept/reject operations, and provides a `ChangeSet` interpretation helper. npm currently reports version 2.4.0 and Apache-2.0 licensing (re-check at adoption time).

**Use:** Strong first candidate for editor-level tracked changes and review operations.

**Critical compatibility test:** Determine whether its `dataTracked` marks/attributes and transaction behaviour survive `@automerge/prosemirror` round-trips and remote Automerge updates without creating duplicated or inconsistent state. It was not built specifically as an Automerge branch-conflict resolver.

#### Reuse: `prosemirror-changeset`

Reference: [ProseMirror Changeset README](https://github.com/ProseMirror/prosemirror-changeset)

It computes insertion/deletion spans between ProseMirror documents and permits arbitrary metadata on spans (for example author, timestamp, or invertible step data). MIT licence per repository README.

**Use:** Text/block diff primitives and attaching metadata to changes.

**Limit:** It does not identify the causal history or determine whether two offline branches have a semantic conflict. It must be supplied with the correct base/current branch documents and metadata.

#### Build (small integration layer): attribution mapping

Zuno needs a mapping between:
- Automerge change hash/author metadata;
- authenticated Zuno account identity;
- device identity;
- ProseMirror transaction/step;
- stable Zuno block ID and text ranges;
- insertion/deletion/formatting provenance.

Prefer deriving this index from Automerge history plus tracked-change metadata. Do not create a second independent document event log unless a concrete missing capability requires it.

### 5.4 Conflict comparison and resolution interface

#### Reuse/adapt
- [Automerge conflict inspection](https://automerge.org/docs/reference/documents/conflicts/) — inspect concurrent values where Automerge exposes object-property conflicts.
- [ProseMirror Changeset](https://github.com/ProseMirror/prosemirror-changeset) — insertion/deletion comparison.
- [Manuscripts Track Changes](https://github.com/Atypon-OpenSource/manuscripts-track-changes-plugin) — show, accept and reject editor changes.

#### Optional commercial alternative: Tiptap Track Changes

References:
- [Tiptap Track Changes overview](https://tiptap.dev/docs/tracked-changes/getting-started/overview)
- [Tiptap pricing](https://tiptap.dev/pricing)

It provides polished suggestion-mode and per-user attribution features, but it is a paid add-on/private registry product. Tiptap's core real-time collaboration extension is Yjs-based, so do not assume its collaboration stack can be used with Automerge. Evaluate it only if the license/cost and Automerge compatibility are acceptable.

#### BUILD: Zuno semantic conflict policy and branch-to-review bridge

No mature, drop-in library was identified that takes two independently edited Automerge rich-text branches and reliably classifies all Zuno cases into safe auto-merges versus human-review conflicts.

Zuno must implement a thin policy/adapter layer that:
1. Identifies the common ancestor and competing branch heads.
2. Compares branch changes at stable block/range level.
3. Allows clearly disjoint changes to remain automatically merged.
4. Flags overlapping text replacements when intent is ambiguous.
5. Flags delete-vs-edit, split-vs-edit, move-vs-edit, formatting-vs-delete and incompatible table/structure changes for review.
6. Retains references/content for both alternatives and the common base.
7. Converts the unresolved alternatives into review proposals using the chosen track-changes UI engine.
8. Records resolution as a new Automerge change; never erase the original branches as a side effect of accepting a proposal.

**Do not write a new generic diff algorithm.** Use ProseMirror Changeset/track-changes tooling for ranges and rendering. The custom part is causal branch selection, semantic classification, and safe conversion to review proposals.

**Important:** A user clicking a visual “line” must resolve a stable block/range, not a line number. Line numbers shift when text is inserted. Use stable block IDs and position mapping/anchors.

### 5.5 Document schema, validation and migrations

#### Reuse: ProseMirror schema

Reference: [ProseMirror guide](https://prosemirror.net/docs/guide/)

Use ProseMirror's schema system to define legal document nodes, marks, and nesting. Use the Automerge SchemaAdapter to map supported nodes/marks.

#### Reuse: Zod

Reference: [Zod documentation](https://zod.dev/)

Use Zod for runtime validation of Zuno document envelopes, metadata, provider messages, import/export boundaries and migration inputs. It can infer TypeScript types and produce JSON Schema.

#### Evaluate: `@pasblin/versioned-json`

Reference: [versioned-json GitHub repository](https://github.com/pasblin/versioned-json)

This MIT-licensed framework-agnostic library offers per-version JSON schemas, ordered forward migrations, deprecations, retirement and pluggable validators, including optional Zod support.

**Status:** Evaluation candidate, not a mandatory dependency. Check maintenance, release quality, test coverage, API stability and whether its model fits Automerge documents before adopting. It is for versioned JSON lifecycle management, not an Automerge migration engine by itself.

#### BUILD: Zuno document specification and transformations

Zuno must define:
- supported block types and marks;
- attributes and nesting constraints;
- stable block identity strategy;
- embed/asset reference format;
- comments/annotations model;
- document metadata;
- schema version policy;
- migration transformations between Zuno schema versions;
- fallback for unsupported future nodes.

Use existing schema and validation frameworks. Do not invent a new schema language or generic validation framework.

### 5.6 Document permissions, identity and end-to-end encryption

#### POC / future candidate: Keyhive

References:
- [Automerge December 2026 release update](https://automerge.org/blog/2026-december/)
- [Automerge Repo Keyhive package](https://github.com/automerge/automerge-repo-keyhive)

Keyhive is designed for identity, membership, access levels and encryption. The current integration provides relay/read/edit/admin levels and document membership management.

**Status as checked 28 December 2026:** `@automerge/automerge-repo-keyhive` is listed as `0.9.0-alpha.3` on the npm `next` tag; its public API may change and the project states that a red-team audit is still forthcoming. The previous standalone repository is deprecated in favour of the package in the Automerge Repo monorepo.

**Decision:** Study and prototype Keyhive. Do not rely on it for production document security until its maturity, API, security audit, recovery and revocation semantics are reviewed.

#### Reuse now: provider-managed folder sharing (limited)

Use Google Drive/OneDrive/Dropbox sharing to allow collaborators access to a common sync folder for an early non-sensitive prototype. This is provider-level folder permission, not Zuno document-level authorization.

#### BUILD: Zuno permission UX and policy mapping

Zuno still needs to decide and present:
- who owns a document;
- who can view, edit, invite, administer;
- how membership changes propagate;
- what happens when access is revoked while a device is offline;
- what happens to already downloaded content and keys;
- how invitations and identity verification work;
- how keys are recovered when a user loses a device.

Do not design custom cryptography. Reuse Keyhive or another audited protocol once production-ready. Remember that revocation cannot make a recipient forget plaintext/keys already downloaded.

### 5.7 Cloud provider transport

This is the most important unresolved integration area.

#### Candidate: RxDB Google Drive replication

Reference: [RxDB Google Drive replication](https://rxdb.info/replication-google-drive.html)

It replicates a client-side RxDB database into a folder in the user's Google Drive, supports offline operation and cross-device sync without a database server. The documentation describes it as a **beta** feature and specifically describes a single user's devices signing into the same Google account.

#### Candidate: RxDB OneDrive replication

Reference: [RxDB OneDrive replication](https://rxdb.info/replication-microsoft-onedrive.html)

Similar concept using Microsoft Graph. Also explicitly beta and documented for a single user's devices using the same Microsoft account.

#### Critical limitation

These plugins replicate **RxDB collections**, not Automerge Repo/Subduction directly. They are not drop-in Automerge network adapters. Their documented single-account scenario does not establish support for multi-account collaboration through a folder shared with multiple people. RxDB's normal replication/conflict semantics must not be allowed to discard Automerge envelope records.

#### Required POC

Test whether RxDB can safely act as a transport carrier for immutable Automerge/Subduction messages:
- each message gets a unique immutable ID;
- no two peers update the same record;
- duplicate message delivery is harmless;
- no message is silently dropped by RxDB conflict resolution/cleanup;
- all collaborators with separate accounts can access the shared location;
- provider cursors, pagination and stale listing are handled;
- retry after interruption works;
- history retention supports devices returning after long offline periods.

If it does not pass, do not force RxDB into the architecture.

#### Likely fallback: custom Subduction `NetworkAdapter` using provider-backed mailboxes

Subduction's custom transport interface is byte-oriented (`sendBytes`, `recvBytes`, `disconnect`, `onDisconnect`). A file-backed mailbox may be implementable as an adapter which writes unique immutable message objects and discovers inbound messages through provider APIs.

This is a **POC**, not a proven existing integration. Verify that Subduction's handshake/message pattern can be represented as durable asynchronous mailbox delivery and that message routing/acknowledgement works for multiple peers.

Do not implement a cloud provider as a Subduction `StorageAdapter`: the storage contract requires consistent prefix reads, atomic batch writes and compare-and-swap. Ordinary cloud file APIs do not provide these guarantees as a general transactional store.

#### Provider APIs to reuse if custom adapters are required

- [Google Drive API — manage files](https://developers.google.com/workspace/drive/api/guides/manage-files)
- [Google Drive API — track changes](https://developers.google.com/workspace/drive/api/guides/manage-changes)
- [Microsoft Graph — delta query](https://learn.microsoft.com/en-us/graph/delta-query-overview)
- [Dropbox API — file access and folder traversal](https://docs.dropboxapi.com/dropbox-api/docs/file-access)
- [Dropbox API — OAuth](https://docs.dropboxapi.com/dropbox-api/docs/oauth)
- [Dropbox API — sharing](https://docs.dropboxapi.com/dropbox-api/docs/sharing)

Do not write OAuth, file pagination, upload sessions, provider cursors or SDK calls from scratch if an official provider SDK/API already provides them.

#### BUILD only if no reusable connector passes

A thin provider adapter for the selected provider(s), plus a Subduction mailbox/network bridge, including:
- authentication/token refresh;
- shared-folder selection and access checks;
- immutable message publication;
- provider change-feed cursor persistence;
- retry/backoff and rate-limit handling;
- duplicate detection and message validation;
- incomplete/corrupt message quarantine;
- durable acknowledgements and retention;
- recovery for a device reconnecting after a long offline period.

Do not use timestamps as the source of truth for ordering.

### 5.8 Automated testing and fault simulation

#### Reuse: Vitest

Reference: [Vitest](https://vitest.dev/)

Unit/integration test runner for document engine, adapters, schema, migration and conflict policy.

#### Reuse: fast-check

Reference: [fast-check](https://fast-check.dev/)

Property-based and model-based testing. Generate random operation sequences and shrink failing scenarios to reproducible minimal examples.

#### Reuse: Playwright

References: [Playwright](https://playwright.dev/) and [network/offline emulation](https://playwright.dev/docs/emulation)

Run multi-context/browser tests and verify offline user flows. Do not rely on Playwright offline mode alone to simulate dropped existing WebSockets or WebRTC connections; its documentation describes browser-specific limitations.

#### Reuse: Mock Service Worker (MSW)

Reference: [MSW](https://mswjs.io/)

Mock Google/Microsoft/Dropbox HTTP requests, provider errors, rate limits, stale responses and delayed API calls.

#### Reuse: Automerge Subduction in-memory storage adapter

Reference: [Subduction storage docs](https://automerge.org/docs/reference/subduction/storage/)

Use `DummySubductionStorageAdapter` for isolated tests where appropriate.

#### BUILD: Zuno test model and fault scenarios

Do not build a testing framework. Build Zuno-specific command generators, assertions and fault-injection wrappers.

Commands should include:
- create document;
- insert/delete/replace text;
- split/join paragraph;
- move block;
- change heading/list/table structure;
- change formatting;
- go offline/online;
- upload/download message;
- delay/duplicate/reorder/corrupt message;
- crash/restart device;
- revoke provider access;
- resolve conflict;
- migrate schema.

Assertions should verify:
- every locally acknowledged edit is still present in recoverable history;
- safe edits converge;
- ambiguous edits preserve alternatives;
- repeated messages are idempotent;
- delivery order does not corrupt state;
- invalid/incomplete messages are not applied;
- schema failures do not partially rewrite documents;
- every conflict resolution is itself recoverable;
- all devices that eventually receive the same valid history converge to the same logical document state (or the same explicitly unresolved conflict state).

---

## 6. What we should NOT build ourselves

Unless a proof-of-concept identifies a concrete gap, do not build:

1. A custom CRDT.
2. A second CRDT (do not add Yjs alongside Automerge).
3. A custom causal history/commit graph.
4. A second general-purpose document versioning system.
5. A second snapshot/compaction engine on top of Automerge Repo 3.
6. A generic text diff engine.
7. A generic track-changes framework.
8. A generic schema/validation framework.
9. A generic testing framework.
10. A custom cryptographic protocol.
11. A cloud folder as a transactional database.
12. A central Zuno document database/merge service in the initial architecture.

Prefer extending an existing component through its documented APIs.

---

## 7. What Zuno genuinely needs to build or adapt

This section is intentionally detailed. These are the remaining engineering responsibilities after the reuse audit.

### 7.1 Zuno document schema and mapping

**Why it remains custom:** No existing editor schema exactly represents Zuno's complete document feature set and long-term compatibility requirements.

**Build:**
- A versioned Zuno document schema.
- ProseMirror node/mark definitions for Zuno features.
- Automerge SchemaAdapter mapping for supported nodes/marks.
- Stable block IDs where required for comments, history and conflict review.
- Explicit representation for tables, assets, embeds, math and custom blocks.
- Migrations between Zuno schema versions.
- Import/export compatibility tests.

**Reuse:** ProseMirror schema system, Automerge rich-text primitives, Zod, optional `versioned-json` after evaluation.

### 7.2 Cloud transport bridge

**Why it remains custom:** No reusable provider discovered implements the exact combination of Automerge Repo 3/Subduction + arbitrary user's Drive/OneDrive/Dropbox folder + shared multi-account collaboration.

**Build/adapt:**
- A Subduction-compatible network/mailbox bridge or a carefully bounded envelope transport.
- Provider-specific adapters only where a reusable connector cannot pass tests.
- Durable outbox/inbox and acknowledgement tracking.
- Provider change-feed cursor storage.
- Message verification, retry and recovery.
- Multi-account shared-folder discovery and authorization tests.

**Reuse first:** RxDB Drive/OneDrive replication POCs and official provider SDKs/APIs.

**Do not:** treat RxDB as the document engine, trust its default conflict resolver for Automerge messages, or use Drive as a transactional Subduction storage adapter.

### 7.3 Semantic conflict classifier and branch-to-review adapter

**Why it remains custom:** Existing track-changes libraries handle suggestions/changes within an editor; they do not provide Zuno's complete semantic classification across independent offline Automerge histories.

**Build:**
- Common-ancestor/branch comparison orchestration.
- Classification rules for disjoint vs ambiguous edits.
- Delete-vs-edit, split-vs-edit, move-vs-edit, format-vs-delete and table conflicts.
- Mapping between Automerge history and editor ranges.
- Conversion of alternatives into reviewable suggestions.
- Persistent unresolved conflict records/references.
- A resolution operation that preserves source alternatives.

**Reuse:** Automerge conflict/history APIs, ProseMirror Changeset and Manuscripts Track Changes for display/accept/reject where compatible.

### 7.4 Attribution mapping

**Why it remains custom:** Automerge author metadata is change-level; the user wants paragraph/selection-level contribution history.

**Build:**
- Map Automerge authors to authenticated Zuno account profiles.
- Separate account ID, device ID, Automerge actor identity and session ID.
- Associate editor transactions and changed ranges with Automerge change hashes.
- Preserve deleted-text provenance according to retention policy.
- UI for paragraph/selection contribution history.

**Reuse:** Automerge author metadata and Manuscripts Track Changes / ProseMirror Changeset. Do not duplicate the full CRDT history in an unrelated audit database.

### 7.5 Permission UX and security integration

**Why it remains partly custom:** Keyhive's protocol may provide cryptographic primitives, but Zuno still needs the user-facing permission model, invitation/recovery flows and integration with cloud folder membership.

**Build/adapt:**
- Zuno permission UI and role mapping.
- Invitation and identity verification UX.
- Provider folder membership checks.
- Offline revocation behaviour and user messaging.
- Key recovery/device replacement flows, once the protocol is selected.

**Reuse:** Keyhive after maturity/security review; provider-managed folder sharing for limited prototypes. Do not design custom cryptography.

### 7.6 Test model and failure simulator

**Why it remains custom:** Test frameworks execute tests; they do not know Zuno's invariants or generate our domain-specific structural operations automatically.

**Build:**
- fast-check command/model definitions.
- Deterministic network/storage fault injector.
- Regression fixtures for every discovered data-loss bug.
- Playwright multi-device flows.
- CI thresholds and test reports.

**Reuse:** Vitest, fast-check, Playwright, MSW, Automerge's in-memory adapter.

---

## 8. Storage and synchronization design cautions

### 8.1 Local storage vs cloud transport

Use Automerge Repo's local IndexedDB adapter as each browser/device's durable local repository.

Do not try to make the user's cloud folder fulfil Subduction's local `StorageAdapter` contract. Subduction storage expects consistent prefix reads, atomic batch operations and compare-and-swap. Ordinary cloud file APIs are not transactional key/value stores.

The cloud provider should be approached as a transport/message relay through a Subduction network adapter or a separately justified transport bridge.

### 8.2 Immutable publication

If the chosen transport uses files as messages:
- use unique immutable object names/IDs;
- never overwrite a shared `document.json` or single mutable `HEAD` file as the only source of truth;
- validate document ID, protocol/schema version, payload completeness and hash;
- handle duplicate discovery;
- persist upload/download acknowledgements locally;
- retain data for devices that have been offline for long periods;
- never delete history merely because one device has a newer snapshot.

Do not invent a second operation log that duplicates Automerge Repo's commit/fragment history. Define precisely what is being transported: Subduction/Sedimentree protocol data or another supported Automerge sync representation. Validate this against the Repo 3 public API.

### 8.3 Shared-folder collaboration vs single-account device sync

These are different product cases:

- **Single-user multi-device:** laptop and phone use the same Google/Microsoft/Dropbox account.
- **Multi-user collaboration:** different accounts access a common shared folder or explicit shared transport location.

RxDB's Drive/OneDrive plugin documentation describes the first case (same user/account on devices). It does not prove the second. Test both separately.

### 8.4 No timestamps for conflict ordering

Timestamps are display metadata only. Use Automerge's causal history and document change dependencies for history/convergence. Clock skew must not select content winners.

### 8.5 Browser persistence

IndexedDB is suitable local persistence but browser storage can be cleared/evicted or unavailable. Request persistent storage where appropriate, detect failures, maintain recovery UX, and never equate an editor transaction with a durable local write.

The UI must distinguish:
- saved locally;
- waiting to upload;
- uploaded / published;
- remote changes discovered;
- merged locally;
- unresolved conflict;
- fully synchronized.

---

## 9. Recommended proof-of-concept sequence

Do these as small isolated experiments. Do not implement the entire system before the risky integrations are proven.

### POC 1 — Automerge + Repo 3 local-first editor

- Set up Automerge 3.6, Repo 3 and Subduction.
- Use IndexedDB storage adapter.
- Integrate `@automerge/prosemirror` with a minimal Zuno schema.
- Verify reload/restart and offline edits.
- Test paragraph split/join, nested lists, tables, formatting, embeds and custom nodes.

**Gate:** No document structure is silently lost or invalidated under tested concurrent operations.

### POC 2 — Track changes and authorship

- Add Automerge author metadata.
- Test unique actor identities for two devices.
- Integrate Manuscripts Track Changes.
- Evaluate ProseMirror Changeset for historical range comparisons.
- Verify inserted/deleted text and node changes survive Automerge round-trips and remote updates.

**Gate:** We can identify contributor and affected range for test edits without a duplicate history source.

### POC 3 — Offline branch conflict review

- Create a base document.
- Fork two independent Repo instances.
- Perform independent, overlapping, delete-vs-edit and split-vs-edit operations.
- Exchange sync data after offline periods.
- Inspect branch history and conflict API output.
- Convert ambiguous alternatives into review proposals.

**Gate:** Both source alternatives remain recoverable; safe changes converge; ambiguous changes are not silently accepted as a human decision.

### POC 4 — Cloud transport evaluation

Compare:
1. RxDB Drive/OneDrive replication as an immutable Automerge message-envelope carrier.
2. A direct Subduction `NetworkAdapter` using Drive/Graph APIs as a durable mailbox.

Test:
- same-account multi-device;
- two separately authenticated users sharing a folder;
- delayed/stale directory listing;
- duplicate/out-of-order delivery;
- interrupted upload;
- deleted/renamed object;
- revoked permissions;
- long offline return;
- provider API throttling.

**Gate:** Never lose a committed message; no master/slave conflict handler discards message history; multi-account shared-folder case works if collaboration is in scope.

### POC 5 — Keyhive evaluation

- Pin exact alpha package versions in an isolated branch.
- Test membership, read/edit/admin access, key distribution, revocation, offline member behaviour, account recovery and document sharing.
- Review current audit/security status.

**Gate:** Do not ship until maturity/security review is acceptable. If it is not ready, keep production claims and functionality limited to the chosen provider-level sharing model; do not invent encryption.

### POC 6 — Failure/property testing

- Add fast-check model-based tests and deterministic random seeds.
- Add MSW provider API mocks.
- Add Playwright multi-context offline flows.
- Use Subduction in-memory storage adapter where appropriate.
- Generate thousands of operation sequences and save every minimized failure as a regression test.

**Gate:** All required invariants pass; no acknowledged change disappears without an explicit user resolution.

---

## 10. Required failure test matrix

At minimum, test all these scenarios:

| Scenario | Expected result |
|---|---|
| Two devices edit different paragraphs offline | Both edits survive and converge |
| Two devices replace the same sentence differently | Both alternatives retained for review if classifier marks ambiguity |
| One deletes a paragraph while another edits it | Delete-vs-edit conflict; neither contribution silently discarded |
| One splits paragraph while another edits second half | Correct mapping or structural conflict; no text loss |
| One joins paragraphs while another edits one block | Correct mapping or structural conflict |
| Concurrent formatting and text edits | Formatting and text preserved or conflict surfaced |
| Concurrent table row/column/cell operations | Valid table structure or explicit conflict |
| Duplicate cloud message | Idempotent handling |
| Cloud messages arrive out of order | Dependencies handled; no corruption |
| Upload interrupted | Incomplete payload rejected/not applied |
| Cloud listing stale/delayed | Retry later; no false “fully synchronized” state |
| Device clock skew | No correctness impact |
| Device offline for 30 days | Missing history recovered or an explicit unrecoverable gap shown; never silently reset |
| Browser crash during local write | Last durable state recoverable; uncommitted edit not falsely acknowledged |
| Browser storage unavailable/cleared | Clear warning and recovery status; no false saved claim |
| Provider access revoked | Sync pauses safely; local data remains available |
| New schema version opened by old client | Explicit incompatibility/migration path; no partial mutation |
| Conflict resolution made independently on two devices | Both resolutions/history retained until resolved deterministically |
| Key/member revoked while offline | Defined security behaviour; do not imply already downloaded plaintext is erased |

---

## 11. Proposed implementation order

1. **Inspect the existing Zuno codebase** and identify the current editor, document representation, local persistence, storage connectors and backend plan. Do not assume the project is using ProseMirror/Tiptap until verified.
2. **Create the minimal Automerge Repo 3 proof-of-concept** with current Zuno editor/schema.
3. **Validate rich-text compatibility** and decide whether to use/extend `@automerge/prosemirror`.
4. **Prove attribution and tracked changes** with Automerge author metadata + Manuscripts plugin + ProseMirror Changeset.
5. **Prove branch conflict review** with two offline Repo instances.
6. **Evaluate cloud transports** (RxDB POC versus direct custom Subduction NetworkAdapter); do not write all provider connectors before this decision.
7. **Define the Zuno document schema and migration policy** based on real feature requirements.
8. **Evaluate Keyhive** separately; do not let alpha security tooling block the local-first editor prototype, but do not claim production E2E permissions before it is safe.
9. **Build the failure test harness incrementally** from the first POC.
10. Update the production architecture/backend plan only after the POCs meet their gates.

---

## 12. Explicit instructions for Antigravity

Before editing architecture documents or backend plans:

1. Read the existing project architecture, backend plan, product requirements, editor setup, package manifests, lockfile, and project-specific `CLAUDE.md`/agent instructions.
2. Identify what is already implemented. Do not duplicate it or assume the current architecture matches this handoff.
3. Check exact current package versions, peer dependencies, licences, maintenance/release activity, open issues and compatibility against the repository's framework/editor versions.
4. Treat all items marked **POC ONLY**, **ADAPT**, or **DEFER** as unapproved until the specified test is passed.
5. Do not install every candidate package. First produce a dependency recommendation with reasons and compatibility findings.
6. Do not introduce Yjs alongside Automerge.
7. Do not add RxDB merely because its cloud plugin looks relevant. Test whether it can safely carry immutable Automerge messages and whether multi-account shared-folder collaboration is supported.
8. Do not write a custom CRDT, generic diff engine, custom test framework, generic schema framework, or cryptographic protocol.
9. Do not assume `@automerge/prosemirror` supports all Zuno extensions. Validate the schema and structural operations.
10. Do not make Keyhive a production dependency until its API maturity and security review are acceptable.
11. Do not implement a cloud folder as a Subduction StorageAdapter without proving it satisfies the storage adapter's atomicity/consistency contract. The intended exploration is a network/mailbox transport.
12. Do not create an independent operation log/snapshot system that duplicates Automerge Repo 3's Sedimentree/fragment model. First document exactly which data the cloud transport must carry.
13. Keep the Zuno document schema independent of Automerge's internal storage representation and document the migration/export strategy.
14. Preserve existing project conventions and avoid broad unrelated refactors.
15. After inspection, update the architecture/backend plan with:
    - confirmed decisions;
    - reuse candidates and links;
    - packages actually selected;
    - packages explicitly deferred/rejected;
    - custom Zuno components and their interfaces;
    - data flow and trust boundaries;
    - POC gates and failure tests;
    - unresolved questions and risks.
16. Do not silently convert a proposal into an implemented dependency or production promise. Record decisions and dates.

### Required outputs from Antigravity

- Updated architecture document.
- Updated backend implementation plan.
- A reuse/dependency register (package, role, licence, version, status, compatibility, decision).
- A custom-build register listing only the remaining Zuno-owned work, with interfaces and acceptance criteria.
- A POC plan with explicit pass/fail gates.
- A short list of conflicts between this handoff and the actual codebase.

---

## 13. Current decisions vs open decisions

### Working decisions

- Automerge is the preferred CRDT/document engine.
- Automerge Repo 3 + Subduction is the preferred repository/sync foundation.
- IndexedDB is the browser-local persistence candidate.
- ProseMirror is the editor foundation to evaluate; Tiptap is optional, not assumed.
- No Yjs alongside Automerge.
- User-owned cloud storage is the transport/shared persistence layer, not the merge authority.
- Reuse existing change-tracking, schema, validation and testing libraries wherever compatible.
- Zuno owns semantic conflict policy and its user experience.

### Open decisions requiring evidence

- Does `@automerge/prosemirror` support Zuno's actual schema and operations reliably?
- Can Manuscripts Track Changes be integrated with the Automerge editor binding without divergent/duplicated state?
- Can ProseMirror Changeset reconstruct the desired attribution/review ranges from the branch data we retain?
- Can RxDB Drive/OneDrive safely transport immutable Automerge/Subduction messages, especially across separate accounts sharing a folder?
- Is a file-backed Subduction NetworkAdapter practical and correct for asynchronous delivery?
- What is the exact Dropbox implementation path?
- Is Keyhive mature and audited enough for production permissions/encryption?
- Which document schema version/migration framework best fits Zuno's current content model?
- What local persistence guarantee can Zuno honestly claim across supported browsers/devices?

---

## 14. Research references

The following references were checked for this handoff. Re-check package versions, releases, licences and API stability before implementation.

### Automerge / Subduction
- [Automerge December 2026 update: Repo 3.0, Automerge 3.6, Keyhive status](https://automerge.org/blog/2026-december/)
- [Automerge Repo concepts](https://automerge.org/docs/tutorial/concepts/)
- [Subduction](https://automerge.org/docs/reference/subduction/)
- [Subduction storage](https://automerge.org/docs/reference/subduction/storage/)
- [Subduction networking and custom adapters](https://automerge.org/docs/reference/subduction/networking/)
- [Subduction under-the-hood storage / Sedimentrees](https://automerge.org/docs/reference/under-the-hood/storage/)
- [Automerge Repo 2 → 3 migration guide](https://automerge.org/docs/guides/migrating-from-automerge-repo-2-to-automerge-repo-3/)
- [Automerge ProseMirror adapter repository](https://github.com/automerge/automerge-prosemirror)
- [Automerge conflicts](https://automerge.org/docs/reference/documents/conflicts/)
- [Automerge Repo Keyhive package](https://github.com/automerge/automerge-repo-keyhive)

### Editor tracking and schema
- [Manuscripts Track Changes repository](https://github.com/Atypon-OpenSource/manuscripts-track-changes-plugin)
- [Manuscripts Track Changes npm package](https://www.npmjs.com/package/@manuscripts/track-changes-plugin)
- [ProseMirror Changeset](https://github.com/ProseMirror/prosemirror-changeset)
- [ProseMirror guide/schema](https://prosemirror.net/docs/guide/)
- [Tiptap Track Changes docs](https://tiptap.dev/docs/tracked-changes/getting-started/overview)
- [Tiptap pricing](https://tiptap.dev/pricing)

### Cloud transport candidates and provider APIs
- [RxDB Google Drive replication](https://rxdb.info/replication-google-drive.html)
- [RxDB OneDrive replication](https://rxdb.info/replication-microsoft-onedrive.html)
- [RxDB replication conflict handling](https://rxdb.info/transactions-conflicts-revisions.html)
- [Google Drive file management](https://developers.google.com/workspace/drive/api/guides/manage-files)
- [Google Drive Changes API](https://developers.google.com/workspace/drive/api/guides/manage-changes)
- [Microsoft Graph delta query](https://learn.microsoft.com/en-us/graph/delta-query-overview)
- [Dropbox file access/listing](https://docs.dropboxapi.com/dropbox-api/docs/file-access)
- [Dropbox OAuth](https://docs.dropboxapi.com/dropbox-api/docs/oauth)
- [Dropbox sharing](https://docs.dropboxapi.com/dropbox-api/docs/sharing)

### Schema and testing
- [Zod](https://zod.dev/)
- [versioned-json](https://github.com/pasblin/versioned-json)
- [Vitest](https://vitest.dev/)
- [fast-check](https://fast-check.dev/)
- [Playwright](https://playwright.dev/)
- [Playwright offline/network emulation](https://playwright.dev/docs/emulation)
- [Mock Service Worker](https://mswjs.io/)

---

**End of handoff.**
