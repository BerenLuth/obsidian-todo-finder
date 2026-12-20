# Todo Finder

An Obsidian sidebar panel that looks like the file explorer but shows only notes
with at least one unchecked checkbox (`- [ ]`). Folders without such notes are hidden.

Other plugins add task counts to the file explorer or collect tasks into a list.
Todo Finder is a separate explorer instead: your folder structure, filtered down
to the notes that still have work in them.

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

Requires Obsidian 1.13 or later.

## Development

```sh
npm run lint    # Obsidian's lint rules, the same checks the plugin review bot runs
```

GitHub Actions runs the lint and the build on every push to `main` and on pull requests.

## Releasing

1. `npm version patch` (or `minor`, `major`). This updates `package.json`,
   `manifest.json` and `versions.json`, commits, and creates a tag such as `0.1.1`.
2. `git push --follow-tags`.
3. The release workflow builds the plugin and creates a draft GitHub release
   with `main.js`, `manifest.json` and `styles.css` attached. Add release notes
   and publish it.

## Install in a vault

Copy `main.js`, `manifest.json` and `styles.css` into
`<vault>/.obsidian/plugins/todo-finder/`, then enable **Todo Finder** under
Settings → Community plugins.
