# Zuno Docs

**Product Requirements Document (PRD)**

- **Document type:** Product Requirements Document
- **Product:** Zuno Docs
- **Status:** Product discovery and requirements definition
- **Product category:** Open-source document creation, editing and management platform
- **Platforms:** Web, desktop browsers, tablets and mobile browsers

## 1. Product Overview

### 1.1 What is Zuno Docs?

Zuno Docs is an open-source, web-based document creation, editing, organization and collaboration platform.

It aims to provide a flexible environment where users can create professional documents, organize information, collaborate with others, manage digital assets and work across different devices.

Zuno Docs combines:

- The intuitive, block-based workspace experience associated with Notion.
- The professional document editing capabilities associated with traditional word processors.
- Markdown-based authoring and portability.
- A flexible document organization system.
- Real-time collaboration and offline editing.
- A centralized asset library.
- Optional AI-assisted writing capabilities.

Zuno is not intended to be a direct clone of Google Docs or Notion. It should establish its own product identity and experience.

### 1.2 Product philosophy

The fundamental principle behind Zuno is:

Powerful functionality should not make everyday work complicated.

Zuno should be:

- Minimal and intuitive.
- Fast and responsive.
- Flexible and customizable.
- Reliable and predictable.
- Accessible across devices.
- Capable of professional document creation.
- Open-source and extensible.
- Useful without requiring AI.

Zuno must avoid becoming:

- Overly complicated.
- Visually cluttered.
- Slow or resource-heavy.
- Difficult to navigate.
- Restrictive in everyday editing.
- Dependent on AI for ordinary functionality.
- Filled with features that interrupt productivity.

Features should be introduced only when they provide meaningful value.

## 2. Target Audience

Zuno Docs should serve a broad audience rather than being designed exclusively for one profession.

Primary audiences include:

1. Students creating notes, assignments and academic documents.
2. Professionals preparing reports, proposals and business documents.
3. Developers documenting projects, writing technical documentation and embedding code.
4. Researchers preparing papers, references and structured research material.
5. Writers creating articles, manuscripts and other written content.
6. Everyday users managing personal documents and information.
7. Teams collaborating on shared documents.

The product should support both simple everyday writing and advanced professional workflows.

## 3. Product Architecture and Account Model

### 3.1 Account structure

Users must have an account to create and own documents.

The account system is intended to discourage spam, establish document ownership and support collaboration.

The current account model is:

- Users can maintain multiple workspaces.
- Each workspace requires a separate account.
- Each account has its own storage-provider connections.
- Connections and account settings remain separate between accounts.

**Decided 2026-12-23:** one account per workspace stays. A user can be signed in to several accounts at once and switch between them whenever needed.

**Decided 2026-12-29 (`DEC-20261229-05`):** writing in Zuno needs an account. Guests who open a shared document don't (see 3.3). Everyone starts with an empty workspace and a short tour. [architecture.md](../engineering/architecture.md) has the details.

The distinction between account identity, workspace organization and external storage connections must remain clear in the product architecture.

### 3.2 Authentication

Potential authentication providers:

- Google.
- Microsoft.
- Discord.
- Slack.

The final authentication-provider list remains undecided.

Connecting an identity provider for authentication must be separate from granting Zuno permission to access that provider's storage.

### 3.3 Guest access

Users without an account should be able to open shared documents in guest mode.

The exact permissions available to guests, including commenting and editing, remain to be finalized.

**Decided 2026-12-24:** guests can view shared documents. They can comment only if the owner turns commenting on for that document; it is off by default. Editing requires an account. Owners can remove guest comments.

### 3.4 Document storage

**Decided 2026-12-23:** Zuno Docs does not store or host users' files. Users choose where their documents live:

- On their own device (browser IndexedDB or a chosen local/OS-mounted folder).
- In cloud or enterprise storage they connect (S3-compatible buckets such as Cloudflare R2, AWS S3, Google Cloud Storage, MinIO, or Backblaze B2; Dropbox; Nextcloud/WebDAV; and Google Drive once domain verification is in place).
- On their own server or NAS.

This covers everything that belongs to a document, including its assets and version history.

**Decided 2026-12-24:** when an owner chooses to share a document, its readable content may pass through a Zuno server while people use it. The server never stores it. Documents that aren't shared don't pass through Zuno's servers.

**Decided 2026-12-24:** for people who share, Zuno's service may keep a key to their storage, so shared documents open while the owner is offline. That key must not give access to documents they haven't shared. How to achieve this is still open.

## 4. Workspace and Navigation

### 4.1 Main workspace

After signing in, users should land in a Notion-inspired workspace.

The interface should use a persistent navigation sidebar containing user-organized content.

The workspace should prioritize navigation and document access rather than presenting a complicated dashboard.

### 4.2 Sidebar

The sidebar should be customizable.

Users should be able to create and organize their own navigation content.

The sidebar should support the following core destinations:

- Recents.
- Starred/Favourites.
- User-created folders.
- Nested folders.
- Pages and nested pages.
- Tags or tag-based navigation.
- Other user-created navigation sections.

The exact customization controls will be determined during UX design.

### 4.3 Recents

Recents should function as a comprehensive activity and navigation area.

It should include:

- Recently opened documents.
- Recently edited documents.
- Relevant document activity and history.
- Other useful recent interactions.

The detailed filtering and presentation model will be determined later.

### 4.4 Starred/Favourites

Zuno should provide a dedicated Starred or Favourites section in the sidebar.

Users should be able to mark documents for quick access independently of their folder location.

### 4.5 Document creation

Users should have four primary creation options:

1. Blank document.
2. Create from a template.
3. Import an existing file.
4. Create from Markdown.

The creation flow should remain simple and accessible.

## 5. Document Organization

### 5.1 Folder system

Zuno should support:

- Folders.
- Nested folders.
- Pages inside pages.
- Hierarchical organization.
- User-created organizational structures.

### 5.2 Single primary location

Each document should have one primary organizational location.

A document should not appear as though it independently belongs to multiple folders.

Tags should provide cross-cutting organization instead.

For example, a research document can belong to the Research folder while carrying both College and Science tags.

This avoids ambiguity when finding, moving or deleting documents.

### 5.3 Tags

Users should be able to create their own tags.

Zuno should not force users into a rigid predefined tagging taxonomy.

Tags should support filtering, searching and document discovery.

### 5.4 Tree-based organization

A visual tree-based organization system is an additional product idea.

The exact interpretation remains open. It may involve hierarchical document relationships, a visual knowledge graph or another form of tree navigation.

It should be explored separately before implementation.

### 5.5 Document linking

Users should be able to link documents to other documents.

The system should support:

- Internal document links.
- Navigating directly to referenced documents.
- Backlinks showing which documents reference the current document.

## 6. Global Search and Discovery

Search is a core functionality of Zuno Docs.

Users should be able to find documents quickly, even when their workspace contains a large number of files.

### 6.1 Global search

Search should be capable of finding:

- Document titles.
- Document contents.
- Tags.
- Descriptions.
- Folder names.
- Document properties.
- Other indexed metadata.

Searching should be straightforward and responsive.

Search across connected storage providers is a desirable capability, subject to provider permissions and indexing limitations.

### 6.2 Advanced filters

Search should support multiple filters, including:

- Document type.
- Tags.
- Folder.
- Author.
- Creation date.
- Modification date.
- Storage provider.
- Custom document properties.

Filters should be combinable.

### 6.3 Command palette

Zuno should include a global command palette.

Potential activation shortcuts include Ctrl + K or Ctrl + P.

The command palette should support:

- Opening documents.
- Navigating to folders.
- Creating documents.
- Switching editor modes.
- Accessing settings.
- Performing common actions.
- Quickly navigating the workspace.

The command palette should reduce unnecessary navigation and make Zuno faster to operate.

## 7. Document Editor

The editor is the central component of Zuno Docs.

It must support two distinct presentation modes while maintaining one underlying document.

### 7.1 Hybrid editing model

Zuno should combine:

1. Visual rich-text editing.
2. Markdown authoring and source editing.

Markdown should be usable through typing shortcuts throughout the editor.

An optional Markdown source view should also be available.

The underlying document representation should support structured rich content rather than treating the entire document as unstructured Markdown.

### 7.2 Canvas mode

Canvas mode is the default mode for newly created documents.

It should provide a Notion-like block-based editing experience.

Canvas means an infinite, vertically flowing document, not a freely positioned graphic design canvas.

Characteristics:

- No conventional page boundaries.
- Block-based content.
- Minimal formatting interface.
- Slash commands.
- Drag-and-drop block rearrangement.
- Nested blocks.
- Block-type conversion.
- Flexible content organization.
- Simplified typography.

### 7.3 Paginated mode

Paginated mode should provide a traditional professional document editing experience similar to Google Docs.

It should support:

- Visible page boundaries.
- Page margins.
- Page breaks.
- Section breaks.
- Headers and footers.
- Page numbering.
- Detailed typography controls.
- Document layout controls.

### 7.4 Switching between modes

Users should be able to switch between Canvas and Paginated mode at any time.

Both modes must operate on the same document.

Switching should not create a duplicate document or discard content.

**Decided 2026-12-26:** what belongs to the words (font, size, colour, line spacing) looks the same in both modes. What belongs to the paper (size, margins, headers, footers, page numbers) shows only in Paginated mode.

The system should preserve supported formatting and content wherever possible.

Canvas-to-Paginated conversion should support automatic pagination by default, alongside manual page breaks and layout controls.

### 7.5 Formatting

Both modes should support core formatting:

- Bold.
- Italic.
- Underline.
- Headings.
- Lists.
- Block formatting.
- Basic alignment.
- Links.
- Other common text formatting.

Canvas mode should keep controls minimal.

Paginated mode should expose more detailed controls, including:

- Font family.
- Font size.
- Font weight.
- Text alignment.
- Indentation.
- Line spacing.
- Page layout.
- Margins.

### 7.6 Slash commands

Typing `/` should open a searchable block-insertion menu.

Potential blocks include:

- Headings.
- Paragraphs.
- Lists.
- Tables.
- Images.
- Code blocks.
- Mathematical equations.
- Diagrams.
- Charts.
- Task lists.
- Other supported content types.

### 7.7 Block interactions

The editor should support:

- Dragging blocks.
- Rearranging content.
- Nesting blocks.
- Converting block types.
- Moving content between sections.
- Selecting and manipulating multiple blocks where appropriate.

## 8. Rich Content Support

Zuno must support professional and technical content.

### 8.1 Code blocks

Code blocks should support:

- Syntax highlighting.
- Language selection.
- Copy functionality.
- Editable source.
- Multiple programming languages.

### 8.2 Mathematical equations

Equation support should include:

- Inline equations.
- Block equations.
- LaTeX input.
- Visual equation editing.

### 8.3 Task lists

Task lists should support:

- Interactive checkboxes.
- Nested tasks.
- Editable list items.

These should be document elements, not a replacement for a dedicated task-management application.

### 8.4 Diagrams

Zuno should support diagrams and flowcharts.

Potential diagram types:

- Flowcharts.
- Sequence diagrams.
- Entity-relationship diagrams.
- Class diagrams.
- State diagrams.

The system should support both:

- Visual diagram construction.
- Source editing using Mermaid or equivalent diagram syntax.

Rendered previews should be available.

### 8.5 Images and media

Images should support:

- Resizing.
- Cropping.
- Captions.
- Text wrapping.
- Positioning and layout controls.

Embedded media should have suitable previews and interaction controls.

### 8.6 Tables

Tables should support:

- Row and column creation.
- Cell editing.
- Basic cell formatting.
- Resizing.
- Appropriate merged-cell functionality.

Zuno Docs should not attempt to become an advanced spreadsheet application.

Advanced spreadsheet calculations, formulas and data manipulation belong in the separate Zuno Sheets product.

### 8.7 Charts and visualizations

Users should be able to create charts directly in documents.

The system should support:

- Pasting spreadsheet data.
- Importing CSV data.
- Recognizing tabular data when pasted.
- Converting data into editable document tables.
- Creating visualizations from that data.

Pasted structured data should not simply be dumped into the document as unformatted text.

## 9. Professional Document Features

Zuno should support advanced document preparation.

Required capabilities include:

- Automatic table of contents based on headings.
- Headers and footers.
- Page numbering.
- Footnotes.
- Endnotes.
- Academic citations.
- Bibliographies.
- Cross-references.
- Document outlines.
- Navigation between sections.
- References to figures, tables and equations.

Potential citation styles:

- APA.
- MLA.
- Chicago.
- IEEE.
- Other commonly used academic formats.

The document outline should allow users to navigate long documents quickly.

## 10. Import, Export and File Compatibility

Zuno should provide broad document and asset compatibility.

The product should distinguish between three types of file support:

1. Native editing.
2. Import and conversion into editable Zuno content.
3. Attachment and preview without full editing.

Supporting a file extension does not automatically mean supporting every editing operation associated with that format.

### 10.1 Document formats

Required formats to consider:

- DOCX.
- PDF.
- Markdown.
- HTML.
- ODT.
- DOC.
- RTF.
- TXT.
- XML.
- EPUB.

### 10.2 Images

Potential formats:

- JPG/JPEG.
- PNG.
- GIF.
- WebP.
- SVG.
- TIFF.
- AVIF.
- HEIC.
- ICO.

### 10.3 Spreadsheets and structured data

- XLS.
- XLSX.
- CSV.
- TSV.
- ODS.
- JSON.
- YAML.

### 10.4 Presentations

- PPT.
- PPTX.
- PPS/PPSX.
- ODP.
- KEY.

### 10.5 Audio and video

Audio:

- MP3.
- M4A.
- OGG.
- WAV.
- FLAC.

Video:

- MP4.
- MOV.
- AVI.
- M4V.
- WebM.
- OGV.
- WMV.
- 3GP.

### 10.6 Developer and technical files

- TEX.
- BIB.
- Mermaid source.
- SQL.
- IPYNB.
- ZIP.

This compatibility list is a product direction, not a promise that every format will be fully editable.

### 10.7 Import/export fidelity

Import and export should preserve, as far as technically possible:

- Formatting.
- Document structure.
- Images.
- Tables.
- Equations.
- Lists.
- Links.
- Page layout.
- Metadata.

PDF export should support professional document output.

## 11. Asset Library

Zuno should include a centralized asset library.

The library should allow users to manage digital assets independently of individual documents.

### 11.1 Supported assets

The library should accommodate:

- Images.
- PDFs.
- Audio.
- Video.
- Spreadsheets.
- Documents.
- Other supported files.

### 11.2 Asset browsing

Users should be able to:

- Browse assets.
- Search by filename.
- Filter by file type.
- Filter by date.
- Filter by metadata.
- View previews and thumbnails.
- Inspect asset properties.

### 11.3 Metadata

The asset inspector should display available metadata.

For images, potential metadata includes:

- Capture date and time.
- Camera model.
- Lens.
- ISO.
- Aperture.
- Shutter speed.
- Focal length.
- GPS coordinates.
- Creator.
- Copyright.
- Image dimensions.
- File format.
- File size.

Metadata standards to consider include EXIF, IPTC and XMP.

### 11.4 Editable metadata

Users should be able to edit user-managed metadata, including:

- Descriptions.
- Keywords.
- Copyright information.
- Licenses.
- Custom fields.

Original embedded metadata must not be silently modified.

Original metadata and user-added metadata should remain distinguishable.

Missing metadata must be shown as unavailable rather than inferred.

Sensitive metadata, such as GPS coordinates, should respect access permissions.

### 11.5 Asset reuse

Assets should be reusable across the Zuno ecosystem.

For example, an image uploaded once could be used in Zuno Docs and later Zuno Sheets or other Zuno products.

Removing an image from a document should not automatically delete the original library asset.

The relationship between an original asset and its document references should remain clear.

## 12. AI Writing Assistant

AI should enhance Zuno rather than become a dependency.

The entire product must remain usable without AI.

**Decided 2026-12-29 (BYOK & Architecture):** AI uses **Bring Your Own Key (BYOK)** or a local model (like Ollama) and stays off by default. Local models and CORS-open gateways run directly from the browser; providers that block browser CORS (`OpenAI`, `Gemini`, `Anthropic`) or heavier features (workspace RAG/citations) run either via a stateless, zero-logging pass-through with explicit user consent or via the optional self-hosted `Python + FastAPI` Docker service. Zuno never stores user AI keys or document text on a central server.

### 12.1 Writing assistance

Potential capabilities:

- Spelling correction.
- Grammar correction.
- Sentence clarity.
- Readability improvement.
- Rewriting.
- Paraphrasing.
- Shortening.
- Expanding.
- Tone adjustment.
- Translation.

Potential tones include:

- Professional.
- Academic.
- Casual.
- Formal.
- Concise.

### 12.2 Contextual AI actions

When text is selected, users should be able to invoke contextual actions.

Examples:

- Improve writing.
- Fix grammar.
- Change tone.
- Rewrite.
- Shorten.
- Expand.
- Explain.
- Translate.

### 12.3 AI assistant panel

A dedicated assistant panel should be available.

It should allow users to:

- Ask questions about the current document.
- Generate content.
- Revise existing content.
- Research information.
- Assist with citations.
- Translate content.
- Explain complex material.

### 12.4 Review and approval

AI modifications must not silently overwrite the original document.

Changes should appear as suggestions or previews.

Users should be able to:

- Accept.
- Reject.
- Edit before accepting.

### 12.5 Deferred functionality

Document summarization is not currently considered a core requirement and should remain a future consideration.

## 13. Collaboration and Sharing

Real-time collaboration is an important part of Zuno Docs.

### 13.1 Sharing

Users should be able to share:

- Individual documents.
- Entire folders.

Folder sharing should support permission inheritance.

Confirmed requirement: granting Editor access to a folder should provide editing access to documents and subfolders inside it.

Other inherited permission behaviours need further definition.

### 13.2 Sharing methods

Potential methods:

- Invitations.
- Shareable links.
- Access restricted to invited people.
- Access available to anyone with the link.

### 13.3 Permissions

Potential permission levels:

- Viewer.
- Commenter.
- Editor.

The exact permission model remains to be finalized.

### 13.4 Presence

Users should be able to see collaborators who are currently viewing or editing a document.

Presence should include:

- Profile pictures.
- Collaborator names.
- Live editing indicators.
- Visible collaborator cursors.
- Cursor identity.

### 13.5 Comments

Comments should support:

- Inline comments.
- Threaded discussions.
- Replies.
- Comment resolution.

### 13.6 Suggestion mode

Users should be able to propose document modifications without directly replacing the original content.

The document owner or authorized collaborators should be able to accept or reject suggestions.

### 13.7 Notifications

Initial notification direction:

- In-app notifications.
- Important events such as invitations, access changes and mentions.

Email notifications should not be a core initial requirement.

Notifications for every minor document edit or cursor movement should be avoided.

Daily or weekly activity digests could be considered later.

## 14. Offline Editing and Synchronization

Offline functionality is important.

Users should be able to continue editing documents when their internet connection is unavailable.

### 14.1 Offline behaviour

The application should:

- Allow continued editing.
- Save changes locally.
- Track unsynchronized changes.
- Synchronize automatically after reconnection.
- Display synchronization status.

### 14.2 Conflict resolution

When multiple users edit content while disconnected, the system should attempt automatic merging wherever possible.

When conflicting changes cannot be safely merged:

- Preserve both versions.
- Avoid silently overwriting user work.
- Show the conflict to affected users.
- Allow users to inspect differences.
- Allow users to keep either version.
- Allow manual combination.
- Support discussion before resolving the conflict.

Preserving user data must take priority over automatic conflict resolution.

## 15. Version History

Zuno should maintain document version history.

Users should be able to:

- View previous versions.
- See who made changes.
- See when changes occurred.
- Compare versions.
- Restore earlier versions.
- Retain access to the current version after restoring an older one.

Restoration must not destroy recoverable document history.

## 16. Document Security and Control

### 16.1 Document locking

Users should be able to lock:

- Entire documents.
- Individual sections.
- Individual blocks.

Authorized users should be able to unlock protected content.

Locking must work during collaborative editing.

Read-only access and edit locking should be treated as separate concepts.

### 16.2 Password protection

Individual documents should support password protection.

This should be separate from ordinary account authentication and sharing permissions.

The exact password-protection model requires technical and security design.

### 16.3 Download and copy restrictions

Document owners should be able to restrict:

- Downloads.
- Printing.
- Copying content.

These restrictions can discourage unauthorized copying but cannot guarantee protection against screenshots, photography or external capture.

### 16.4 Access history

Zuno should maintain an access and activity history.

Potential events include:

- Document opened.
- Document edited.
- Document downloaded.
- Document printed, where detectable.
- Document shared.
- Permissions changed.

The history should include the relevant user and timestamp.

## 17. Document Lifecycle

### 17.1 Recycle Bin

Deleted documents should enter a Recycle Bin.

Requirements:

- Documents remain recoverable for 30 days.
- Users can restore documents before expiry.
- Permanent deletion happens after the retention period.
- Users should have an appropriate permanent-deletion option.

The exact handling of shared documents, folder deletion and connected-storage deletion must be defined carefully.

### 17.2 Templates

Users should be able to create reusable custom templates.

Templates should support:

- Personal templates.
- Shared team templates.
- Template organization.
- Renaming.
- Duplication.
- Deletion.
- Creating new documents from templates.

### 17.3 Document properties

Documents should support extensive customization.

Potential properties:

- Title.
- Description.
- Tags.
- Categories.
- Author.
- Collaborators.
- Created date.
- Last modified date.
- Custom user-defined properties.

The interface should remain flexible without requiring users to populate unnecessary metadata.

## 18. Mobile, Tablet and Accessibility

Zuno is a web application and must work across different screen sizes.

### 18.1 Responsive experience

Required platforms:

- Desktop browsers.
- Mobile browsers.
- Tablets.

The mobile and tablet experience must be purposefully designed rather than being a compressed desktop interface.

### 18.2 Touch interaction

The editor should support appropriate touch interactions.

Potential capabilities:

- Touch-friendly block controls.
- Text selection.
- Drag-and-drop.
- Tablet-friendly floating toolbars.
- Adaptive sidebars and panels.

### 18.3 Personalization

Users should be able to customize:

- Toolbars.
- Keyboard shortcuts.
- Interface layout.

### 18.4 Accessibility

Accessibility requirements include:

- Screen-reader support.
- Keyboard-only navigation.
- Adjustable text sizes.
- High-contrast modes.

Accessibility must be considered throughout the interface rather than added only at the end.

## 19. Languages and Typography

Multilingual document support is an important area of product discovery.

Requirements still to be finalized include:

- Multiple languages within a single document.
- Right-to-left languages such as Arabic, Urdu and Hebrew.
- Mixed left-to-right and right-to-left content.
- Broad font library.
- Custom font uploads.
- Typography customization.
- Font weights and spacing.

These capabilities need to be considered in the document model and rendering system.

## 20. Themes and Visual Design

Zuno should support:

- Light theme.
- Dark theme.

The overall interface should be minimal, polished and professional.

The editor should prioritize content rather than decorative UI.

**Decided 2026-12-25** (shown in the [UI designs](https://claude.ai/artifact/FpqHM5hHba9NcmRhZeBoTX), private for now):

- The app feels fun and colourful, while the writing area stays calm. Lime `#C6FE1E` is the main colour.
- **Light theme:** bright, with a pale sidebar. Lime is only a background behind dark text; lime text on white can't be read.
- **Dark theme:** truly black, with a charcoal sidebar. Lime marks the main button and the selected item. Other colours appear as thin lines and small tabs rather than large areas.
- **Document pages in the dark theme:** dark too. Canvas is black; Paginated pages are charcoal, so their edges show against the black behind them. This covers the screen only. Printed pages are always white, whatever the theme (decided 2026-12-26).
- Neither theme uses large areas of dark green.
- **Light is what people see first** (decided 2026-12-29, `DEC-20261229-07`), whatever their computer prefers. The home page has a light and dark switch. In the app, Dark and Automatic are in the menu at the bottom left and in Settings. Zuno remembers the choice everywhere.
- Folders and tags are colour-coded but always show their name. Colour is never the only clue.

The following design details remain open:

- Toolbar styling.
- Context-menu behaviour.
- Sidebar visual structure.
- Responsive navigation patterns.

The product should maintain consistency across desktop, tablet and mobile.

## 21. Zuno Ecosystem Integration

Zuno Docs should be designed with the broader Zuno ecosystem in mind.

A separate product, Zuno Sheets, is planned.

The architecture should eventually allow:

- Reusing assets across products.
- Linking documents and spreadsheet resources.
- Embedding spreadsheet content.
- Moving structured data between products.
- Consistent account and integration experiences where appropriate.

However, Zuno Docs should not attempt to implement all advanced spreadsheet functionality itself.

## 22. Open-Source and Extensibility

Open source is a central part of the product identity.

Potential capabilities to explore:

- Public source repository.
- Community contributions.
- Developer APIs.
- Extension or plugin system.
- Third-party integrations.
- Self-hosting possibilities.
- Customization by developers.

The following decisions remain open:

- Contribution guidelines.
- Extension architecture.
- Public API scope.
- Self-hosting model.
- Community governance.

**Decided 2026-12-24** (reasoning in [monetization.md](monetization.md)):

- The product is licensed under AGPL-3.0, version 3 only (`DEC-20261229-04`, section 25 G).
- Outside contributors sign a contributor license agreement before their code is accepted. It lets Zuno also license their code commercially, and promises to keep releasing contributions as open source.

**Proposed 2026-12-23, awaiting approval:**

- Keep every feature in this PRD free, with no artificial limits.
- After 1.0, offer a paid Enterprise edition for organizations: company sign-on, company-wide rules, audit log export and guaranteed support.

## 23. Non-Functional Requirements

These are important product quality requirements that must guide implementation.

### 23.1 Performance

- Fast application startup.
- Responsive editing.
- Minimal interaction latency.
- Efficient rendering of long documents.
- Efficient handling of large assets.
- Smooth navigation.
- Minimal unnecessary background work.

### 23.2 Reliability

- No silent loss of document content.
- Reliable local saving.
- Reliable synchronization.
- Safe conflict resolution.
- Recoverability after unexpected shutdowns.
- Consistent version history.

### 23.3 Security

- Secure authentication.
- Appropriate authorization.
- Secure external storage connections.
- Protection of access tokens and credentials.
- Safe sharing and permission handling.
- Secure document access.

### 23.4 Scalability

The system should be designed to accommodate:

- Large workspaces.
- Large documents.
- Many concurrent collaborators.
- Large asset libraries.
- Multiple connected storage providers.

### 23.5 Maintainability

The product should be modular and maintainable.

The architecture should allow new capabilities to be added without making the editor unnecessarily complex.

**Decided 2026-12-25:** Zuno is one app, split into modules with rules about what each may use (see [architecture.md](../engineering/architecture.md), section 11).

## 24. UX Principles

The following principles should guide every design decision.

### Principle 1: Simplicity first

Users should not need to understand the entire feature set to start writing.

### Principle 2: Progressive disclosure

Advanced functionality should be available when needed without permanently occupying the interface.

### Principle 3: User control

Users should control document organization, appearance, editing preferences and collaboration.

### Principle 4: Data preservation

No silent overwrites, destructive synchronization or unexplained loss of work.

### Principle 5: Consistency

A document should behave predictably across Canvas, Paginated and different devices.

### Principle 6: Optional intelligence

AI should improve workflows without controlling or restricting ordinary document editing.

### Principle 7: Open ecosystem

Zuno should be extensible and work with external services rather than forcing users into a proprietary ecosystem.

## 25. Important Decisions Still Pending

The following questions must be answered before the PRD is considered fully finalized.

### A. Languages and typography

- **Decided 2026-12-23:** documents support multiple languages, right-to-left writing and mixed-direction text, from the first release.
- Should users upload custom fonts?

### B. Storage and integrations

- **Decided 2026-12-23:** Zuno hosts no files; users store them on their device, in connected cloud storage or on their own server (see 3.4).
- **Decided 2026-12-29 (`DEC-20261229-02`, updated from `DEC-20261229-01`):** Support zero-domain-gate consumer, power-user, and enterprise storage first:
  - **`0.1`:** Browser IndexedDB + Local/OS-mounted NAS Folder Picker (`Chrome`/`Edge`) + **S3-compatible object storage** (**Cloudflare R2** `$0` user tier, **AWS S3**, **Google Cloud Storage** S3-interop, **MinIO**, **Backblaze B2**) + **Dropbox (`app_folder`)** *(dev mode covers up to 50 public users without manual test-user emails)*.
  - **`0.2`:** Self-hosted Docker (`server/files`) on company servers, VPS, or NAS.
  - **`0.8`:** **Nextcloud / WebDAV** (self-hosted & institutional private clouds).
  - **Community-funded milestone:** **Google Drive (`drive.file` scope only)** publicly once community sponsors/donations fund a verified custom domain *(works in Google Testing mode for up to 100 invited testers meanwhile)*. Do **not** build Microsoft OneDrive, Box, Apple iCloud Drive, or Proton Drive due to portal/pricing/API barriers.
- What may Zuno's own service keep, such as account details, storage connections and sharing permissions? Partly decided 2026-12-24: it may keep a storage key for people who share, but that key must not reach their unshared documents (see 3.4).
- How do live collaboration and shared links work when the document lives in the owner's storage? Partly decided 2026-12-24: shared content may pass through a Zuno server but is never stored (see 3.4).
- How should external file changes be detected?
- What happens when a file is moved or deleted directly in the external provider?
- How should permissions be handled between Zuno and storage providers?

### C. Saving and recovery

- Continuous local saving or delayed autosave?
- What saving and synchronization indicators should be displayed?
- How should browser crashes and unexpected shutdowns be handled?
- **Decided 2026-12-26:** a copy of a document uses the same files as the original. Replacing a file in one of them leaves the other as it is.
- **Decided 2026-12-26:** all old versions stay for two days, then one a day for a month, then one a week. A version with a name always stays (see section 15).

### D. Ownership and permissions

- How does one workspace hold several people, such as a company's staff, when each workspace has its own account?
- Can document ownership be transferred?
- **Decided 2026-12-24:** guests can view, and comment if the owner allows it. Editing requires an account (see 3.3).
- What happens when a folder owner revokes access?
- Which permissions inherit through folders?

### E. Search

- Should Zuno index connected external files?
- How should indexing work when users revoke provider access?
- Should users be able to save search filters?

### F. Editor behaviour

- **Decided 2026-12-25:** in the dark theme, document pages are dark too: black in Canvas, charcoal in Paginated (see section 20).
- **Decided 2026-12-26:** printed pages are always white, whatever the theme.
- ~~**Decided 2026-12-29:** Zuno is dark until someone chooses Light or Automatic.~~ Superseded the same day by `DEC-20261229-07`.
- **Decided 2026-12-29 (`DEC-20261229-07`, `2026-12-29T18:39:48+05:30`, approved):** Zuno is light until someone chooses Dark or Automatic (see section 20). You asked for it after seeing the home page: "by default the theme should be light mode". The alternative was to follow each computer's own setting. Anyone who had already chosen a theme keeps it.
- **Decided 2026-12-26:** fonts, sizes, colours and line spacing belong to the words, so they look the same in Canvas and in Pages. Paper size, margins, headers, footers and page numbers show only in Pages.
- **Decided 2026-12-26:** switching modes changes nothing in the document. A page break or a table of contents stays where it is; Canvas shows it as a line or a list without page numbers.

### G. Open-source strategy

- **Decided 2026-12-24:** AGPL-3.0, with a contributor license agreement (see section 22).
- **Decided 2026-12-29 (`DEC-20261229-04`, `2026-12-29T15:24:07+05:30`):** "AGPL version 3 only".
  - **Status:** Approved *(you asked for whichever suits the product's identity better; the choice is Claude's)*
  - **Context:** The `LICENSE` file holds the same text either way. The sentence beside it says whether people may also choose a later version of the license.
  - **Decision:** Zuno is under the GNU Affero General Public License, version 3 only (`AGPL-3.0-only`).
  - **Reasoning:** Zuno promises people that they stay in control and that nothing changes behind their backs. "Only" fits that: the terms are exactly the ones everyone can read today. "Or later" would also accept terms that somebody else has yet to write.
  - **Alternatives:** "Version 3 or later". It mixes more easily with projects that move to a newer version, if there ever is one.
  - **Consequences:** You can still allow later versions one day, for code you own or have an agreement for. The other way round doesn't work for code that is already released. Code that is only offered under another version of the AGPL can't be mixed in.
- **Decided 2026-12-23:** self-hosting is supported.
- Should developers be able to create extensions?
- What should the public API expose?

## 26. Product Success Criteria

Zuno's success should not be measured by the number of features alone.

The product should ultimately demonstrate:

1. Users can create and edit documents without needing a tutorial.
2. Users can quickly find documents in large workspaces.
3. Switching between Canvas and Paginated modes does not compromise content.
4. Documents remain accessible across devices.
5. Users can work reliably offline.
6. Collaborative editing preserves user contributions.
7. Importing and exporting maintains strong document fidelity.
8. Advanced features remain accessible without overwhelming everyday users.
9. Users can organize their workspace according to their own needs.
10. The application remains useful without AI or proprietary Zuno storage.

## 27. Final Product Vision

Zuno Docs is intended to be a flexible, open-source document workspace that brings together writing, organization, professional document creation and collaboration.

It should provide a comfortable environment for everyday writing while supporting the complexity required for professional and technical documents.

Its defining qualities should be:

- A clean, customizable workspace.
- A flexible hybrid document editor.
- Powerful document organization and search.
- Rich professional formatting.
- Reliable collaboration and offline support.
- A reusable digital asset library.
- Optional AI assistance.
- Cross-device accessibility.
- Openness and extensibility.

The ultimate objective is not to make the most complicated document editor. It is to make a document editor capable of doing complex things while remaining simple to use.
