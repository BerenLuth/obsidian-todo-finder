# Todo Finder

An Obsidian sidebar panel that looks like the file explorer but shows only notes
with at least one unchecked checkbox (`- [ ]`). Folders without such notes are hidden.

- Each note and folder shows its number of open tasks.
- Click a note to open it; Ctrl/Cmd click or middle click opens it in a new tab.
- Ctrl/Cmd hover shows the page preview; right click shows the usual file menu.
- The panel updates as you edit: tick the last box in a note and it disappears.
- Collapsed folders are remembered with the workspace layout.
- Settings let you choose whether `[/]` (in progress, on by default) and
  `[-]` (cancelled, off by default) count as open. `[ ]` always counts.

Open it with the ribbon icon or the command **Todo Finder: Open panel**.

## Build

```sh
npm install
npm run build   # or: npm run dev, to rebuild on every change
```

## Install in a vault

Copy `main.js`, `manifest.json` and `styles.css` into
`<vault>/.obsidian/plugins/todo-finder/`, then enable **Todo Finder** under
Settings → Community plugins.
