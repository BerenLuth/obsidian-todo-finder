import { App, PluginSettingTab, Setting } from "obsidian";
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

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("p", {
			cls: "setting-item-description",
			text: "Unchecked checkboxes [ ] always count as open. Choose which other statuses count too.",
		});

		new Setting(containerEl)
			.setName("Count in progress tasks [/]")
			.setDesc("Show notes that have tasks marked [/].")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.includeInProgress).onChange(async (value) => {
					this.plugin.settings.includeInProgress = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName("Count cancelled tasks [-]")
			.setDesc("Show notes that have tasks marked [-].")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.includeCancelled).onChange(async (value) => {
					this.plugin.settings.includeCancelled = value;
					await this.plugin.saveSettings();
				}),
			);
	}
}
