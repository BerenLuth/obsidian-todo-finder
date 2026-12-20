import {
	HoverParent,
	HoverPopover,
	ItemView,
	Keymap,
	Menu,
	TAbstractFile,
	ViewStateResult,
	WorkspaceLeaf,
	debounce,
	setIcon,
} from "obsidian";
import type TodoFinderPlugin from "./main";
import { openStatuses } from "./settings";
import { FileNode, FolderNode, TreeNode, buildTree, folderPaths } from "./tree";

export const VIEW_TYPE_TODO_FINDER = "todo-finder-view";

export class TodoFinderView extends ItemView implements HoverParent {
	hoverPopover: HoverPopover | null = null;

	private root: FolderNode | null = null;
	/** Folder paths the user collapsed. Saved with the workspace layout. */
	private collapsed = new Set<string>();
	/** Rendered note rows by path, to mark the active note. */
	private fileEls = new Map<string, HTMLElement>();
	private summaryEl!: HTMLElement;
	private treeEl!: HTMLElement;

	private scheduleRefresh = debounce(() => this.refresh(), 250, true);

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: TodoFinderPlugin,
	) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_TODO_FINDER;
	}

	getDisplayText(): string {
		return "Todo Finder";
	}

	getIcon(): string {
		return "list-checks";
	}

	getState(): Record<string, unknown> {
		return { ...super.getState(), collapsed: [...this.collapsed] };
	}

	async setState(state: unknown, result: ViewStateResult): Promise<void> {
		const collapsed = (state as { collapsed?: unknown } | null)?.collapsed;
		if (Array.isArray(collapsed)) {
			this.collapsed = new Set(collapsed.filter((p): p is string => typeof p === "string"));
			if (this.treeEl) this.refresh();
		}
		await super.setState(state, result);
	}

	async onOpen(): Promise<void> {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("todo-finder-view");

		const buttons = contentEl.createDiv("nav-header").createDiv("nav-buttons-container");
		this.addHeaderButton(buttons, "chevrons-down-up", "Collapse all", () => {
			if (this.root) this.collapsed = new Set(folderPaths(this.root));
			this.refresh();
			this.app.workspace.requestSaveLayout();
		});
		this.addHeaderButton(buttons, "chevrons-up-down", "Expand all", () => {
			this.collapsed.clear();
			this.refresh();
			this.app.workspace.requestSaveLayout();
		});
		this.addHeaderButton(buttons, "refresh-cw", "Refresh", () => this.refresh());

		this.summaryEl = contentEl.createDiv("todo-finder-summary");
		this.treeEl = contentEl.createDiv("nav-files-container todo-finder-tree");

		const onFileEvent = () => this.scheduleRefresh();
		// "changed" fires when a note is re-parsed; "resolved" also covers the
		// initial indexing that may still be running when this view opens.
		this.registerEvent(this.app.metadataCache.on("changed", onFileEvent));
		this.registerEvent(this.app.metadataCache.on("resolved", onFileEvent));
		this.registerEvent(this.app.vault.on("delete", onFileEvent));
		this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.onRename(file, oldPath)));
		this.registerEvent(this.app.workspace.on("file-open", () => this.updateActive()));

		this.refresh();
	}

	async onClose(): Promise<void> {
		this.scheduleRefresh.cancel();
	}

	refresh(): void {
		if (!this.treeEl) return;
		const scrollTop = this.treeEl.scrollTop;

		this.root = buildTree(this.app, this.app.vault.getRoot(), openStatuses(this.plugin.settings));
		this.treeEl.empty();
		this.fileEls.clear();

		if (!this.root) {
			this.summaryEl.setText("");
			this.treeEl.createDiv({ cls: "search-empty-state", text: "No notes with open tasks." });
			return;
		}

		const { noteCount, count } = this.root;
		this.summaryEl.setText(
			`${noteCount} ${noteCount === 1 ? "note" : "notes"}, ${count} open ${count === 1 ? "task" : "tasks"}`,
		);
		this.renderChildren(this.treeEl, this.root.children);
		this.treeEl.scrollTop = scrollTop;
		this.updateActive();
	}

	private renderChildren(parentEl: HTMLElement, children: TreeNode[]): void {
		for (const child of children) {
			if (child.kind === "folder") this.renderFolder(parentEl, child);
			else this.renderFile(parentEl, child);
		}
	}

	private renderFolder(parentEl: HTMLElement, node: FolderNode): void {
		const path = node.folder.path;
		const itemEl = parentEl.createDiv("tree-item nav-folder");
		const selfEl = itemEl.createDiv({
			cls: "tree-item-self nav-folder-title is-clickable mod-collapsible",
			attr: { "data-path": path },
		});
		const iconEl = selfEl.createDiv("tree-item-icon collapse-icon nav-folder-collapse-indicator");
		setIcon(iconEl, "right-triangle");
		selfEl.createDiv({ cls: "tree-item-inner nav-folder-title-content", text: node.folder.name });
		this.renderFlair(selfEl, node.count);
		const childrenEl = itemEl.createDiv("tree-item-children nav-folder-children");

		// Children are rendered on first expand, so large collapsed folders cost nothing.
		let rendered = false;
		const setCollapsed = (collapsed: boolean) => {
			itemEl.toggleClass("is-collapsed", collapsed);
			iconEl.toggleClass("is-collapsed", collapsed);
			childrenEl.toggle(!collapsed);
			if (!collapsed && !rendered) {
				this.renderChildren(childrenEl, node.children);
				rendered = true;
				this.updateActive();
			}
		};
		setCollapsed(this.collapsed.has(path));

		selfEl.addEventListener("click", () => {
			const collapsed = !this.collapsed.has(path);
			if (collapsed) this.collapsed.add(path);
			else this.collapsed.delete(path);
			setCollapsed(collapsed);
			this.app.workspace.requestSaveLayout();
		});
		selfEl.addEventListener("contextmenu", (evt) => this.showFileMenu(evt, node.folder));
	}

	private renderFile(parentEl: HTMLElement, node: FileNode): void {
		const { file } = node;
		const itemEl = parentEl.createDiv("tree-item nav-file");
		const selfEl = itemEl.createDiv({
			cls: "tree-item-self nav-file-title is-clickable",
			attr: { "data-path": file.path },
		});
		selfEl.createDiv({ cls: "tree-item-inner nav-file-title-content", text: file.basename });
		this.renderFlair(selfEl, node.count);
		this.fileEls.set(file.path, selfEl);

		// Plain click opens in the current tab; Ctrl/Cmd click opens a new tab, as in the explorer.
		selfEl.addEventListener("click", (evt) => {
			void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(file);
		});
		selfEl.addEventListener("auxclick", (evt) => {
			if (evt.button === 1) void this.app.workspace.getLeaf("tab").openFile(file);
		});
		selfEl.addEventListener("mouseover", (event) => {
			this.app.workspace.trigger("hover-link", {
				event,
				source: VIEW_TYPE_TODO_FINDER,
				hoverParent: this,
				targetEl: selfEl,
				linktext: file.path,
			});
		});
		selfEl.addEventListener("contextmenu", (evt) => this.showFileMenu(evt, file));
	}

	private addHeaderButton(parentEl: HTMLElement, icon: string, label: string, onClick: () => void): void {
		const buttonEl = parentEl.createDiv({
			cls: "clickable-icon nav-action-button",
			attr: { "aria-label": label },
		});
		setIcon(buttonEl, icon);
		buttonEl.addEventListener("click", onClick);
	}

	private renderFlair(selfEl: HTMLElement, count: number): void {
		selfEl
			.createDiv("tree-item-flair-outer")
			.createSpan({ cls: "tree-item-flair", text: String(count) });
	}

	/** Shows Obsidian's own file menu (rename, delete, open in new tab, ...). */
	private showFileMenu(evt: MouseEvent, file: TAbstractFile): void {
		evt.preventDefault();
		const menu = new Menu();
		this.app.workspace.trigger("file-menu", menu, file, VIEW_TYPE_TODO_FINDER, this.leaf);
		menu.showAtMouseEvent(evt);
	}

	private updateActive(): void {
		const activePath = this.app.workspace.getActiveFile()?.path;
		for (const [path, el] of this.fileEls) {
			el.toggleClass("is-active", path === activePath);
		}
	}

	private onRename(file: TAbstractFile, oldPath: string): void {
		// Keep a renamed folder collapsed, including the folders inside it.
		for (const path of [...this.collapsed]) {
			if (path === oldPath || path.startsWith(oldPath + "/")) {
				this.collapsed.delete(path);
				this.collapsed.add(file.path + path.slice(oldPath.length));
			}
		}
		this.scheduleRefresh();
	}
}
