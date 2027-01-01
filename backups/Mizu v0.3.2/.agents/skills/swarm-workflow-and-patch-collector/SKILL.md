---
name: swarm-workflow-and-patch-collector
description: Progress reporting every 5 minutes and automated patchnote generation + project backup via @patch-collector sub-agent for Mizu.
---

# Swarm Execution & Patch Management Protocol

## 1. Progress Reporting (Main Agent)
Report progress every **5 minutes** in a concise message containing strictly:
- **Completion:** `X%`
- **Current Activity:** What you and all active swarm agents are currently executing.
- **ETA:** Estimated remaining time in minutes.

---

## 2. Sub-Agent Orchestration: `@patch-collector`
Spawn `@patch-collector` during task execution to handle documentation and versioning backups.

### Task A: Patchnote Generation & Versioning
Compile all current changes into a structured patchnote file.
- **Patchnotes Directory:** `C:\projects\mizu\patchnotes` (all patchnote files must be created and stored in this directory).

#### File Naming & Semantic Versioning
Format: `Patchnote 0.<major>.<minor><patch>.md` (e.g., `Patchnote 0.1.2a.md` inside `C:\projects\mizu\patchnotes\`)
- **`0`**: Pre-release status (constant).
- **`<major>`**: Major new functionality (e.g., themes, groups, media preview).
- **`<minor>`**: Refinements or improvements to existing features.
- **`<patch>` (letter)**: Minor UX/UI tweaks to existing features.
- *Optional Title:* Any numeric version bump may include a thematic title.
- *Override Rule:* If the prompt contains `"не делать патчноут"` (or `"skip patchnote"`), append current changes to the **latest existing patchnote** instead of creating a new file.

#### Structural Hierarchy
Organize changes into logical blocks using strict Markdown headers:
- `#` (**H1**): Category (`Changes` / `New`)
- `##` (**H2**): Domain (`Logic` / `UX` / `UI`)
- `###` (**H3**): Specific area or component affected
- `####`–`######` (**H4–H6**): Granular details, sub-components, or edge cases

#### MizuText Syntax & Metadata
Use standard Markdown combined with custom MizuText extensions:
- `==text==` — Default highlight (yellow)
- `==/<flag>/text==` — Colored/gradient highlight. Flags: `g` (green), `b` (blue), `p` (purple), `r` (red), `c` (cyan), `grad` (gradient)
- `[[file]]` — File reference link
- `[[file/q/text]]` — Inline file quote with link
- `> text` — Standard blockquote
- **Tags:** Every patchnote must include `#tags` describing the affected modules/areas.

---

### Task B: Post-Completion Backup
Once **all** swarm agents finish their tasks:
1. Create a new directory inside the project/backup root named `Mizu v<patchvalue>` (e.g., `Mizu v0.1.2a`).
2. Copy the entire updated project state into this directory.
