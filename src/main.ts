import { Plugin, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, TodoFinderSettingTab, TodoFinderSettings } from "./settings";
import { TodoFinderView, VIEW_TYPE_TODO_FINDER } from "./view";

export default class TodoFinderPlugin extends Plugin {
	settings!: TodoFinderSettings;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.registerView(VIEW_TYPE_TODO_FINDER, (leaf) => new TodoFinderView(leaf, this));
		this.addSettingTab(new TodoFinderSettingTab(this.app, this));

		// Lets hovering a note show the page preview (Ctrl/Cmd hover by default).
		this.registerHoverLinkSource(VIEW_TYPE_TODO_FINDER, {
			display: "Todo Finder",
			defaultMod: true,
		});

		this.addRibbonIcon("list-checks", "Open Todo Finder", () => {
			void this.activateView();
		});

		this.addCommand({
			id: "open-panel",
			name: "Open panel",
			callback: () => void this.activateView(),
		});
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	/** Saves the settings and redraws every open panel with them. */
	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO_FINDER)) {
			if (leaf.view instanceof TodoFinderView) leaf.view.refresh();
		}
	}

	/** Reveals the panel, creating it in the left sidebar if it isn't open. */
	async activateView(): Promise<void> {
		const { workspace } = this.app;
		let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(VIEW_TYPE_TODO_FINDER)[0] ?? null;
		if (!leaf) {
			leaf = workspace.getLeftLeaf(false);
			if (!leaf) return;
			await leaf.setViewState({ type: VIEW_TYPE_TODO_FINDER, active: true });
		}
		await workspace.revealLeaf(leaf);
	}
}
