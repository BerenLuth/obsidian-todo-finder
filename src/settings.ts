import { App, PluginSettingTab, SettingDefinitionItem } from "obsidian";
import type TodoFinderPlugin from "./main";

export interface TodoFinderSettings {
	/** Count `- [/]` (in progress) as an open task. */
	includeInProgress: boolean;
	/** Count `- [-]` (cancelled) as an open task. */
	includeCancelled: boolean;
}

export const DEFAULT_SETTINGS: TodoFinderSettings = {
	includeInProgress: true,
	includeCancelled: false,
};

/** The checkbox characters that count as open with these settings. `[ ]` always counts. */
export function openStatuses(settings: TodoFinderSettings): Set<string> {
	const statuses = new Set([" "]);
	if (settings.includeInProgress) statuses.add("/");
	if (settings.includeCancelled) statuses.add("-");
	return statuses;
}

export class TodoFinderSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: TodoFinderPlugin,
	) {
		super(app, plugin);
	}

	// Declarative settings (Obsidian 1.13+): Obsidian renders them and
	// includes them in settings search. Values are read from and saved to
	// this.plugin.settings by PluginSettingTab.
	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: "Count in progress tasks [/]",
				desc: "Show notes that have tasks marked [/]. Unchecked tasks [ ] always count.",
				aliases: ["status", "checkbox"],
				control: { type: "toggle", key: "includeInProgress", defaultValue: DEFAULT_SETTINGS.includeInProgress },
			},
			{
				name: "Count cancelled tasks [-]",
				desc: "Show notes that have tasks marked [-]. Unchecked tasks [ ] always count.",
				aliases: ["status", "checkbox"],
				control: { type: "toggle", key: "includeCancelled", defaultValue: DEFAULT_SETTINGS.includeCancelled },
			},
		];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		await super.setControlValue(key, value);
		this.plugin.refreshViews();
	}
}
