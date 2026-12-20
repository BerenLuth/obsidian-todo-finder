import { App, TFile, TFolder } from "obsidian";

export interface FileNode {
	kind: "file";
	file: TFile;
	/** Unchecked checkboxes in this note. */
	count: number;
}

export interface FolderNode {
	kind: "folder";
	folder: TFolder;
	/** Unchecked checkboxes in every note below this folder. */
	count: number;
	/** Notes below this folder that have at least one unchecked checkbox. */
	noteCount: number;
	children: TreeNode[];
}

export type TreeNode = FileNode | FolderNode;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/**
 * Counts the tasks in a note whose checkbox character is in `openStatuses`
 * (" " for `- [ ]`, "/" for `- [/]`, ...). Uses Obsidian's parsed metadata
 * cache instead of reading the file. Checkboxes inside code blocks are not
 * list items in the cache, so they are ignored automatically.
 */
export function countOpenTasks(app: App, file: TFile, openStatuses: Set<string>): number {
	const items = app.metadataCache.getFileCache(file)?.listItems;
	if (!items) return 0;
	let count = 0;
	for (const item of items) {
		if (item.task !== undefined && openStatuses.has(item.task)) count++;
	}
	return count;
}

/**
 * Builds the filtered tree for a folder, counting the statuses in
 * `openStatuses`. Returns null when nothing below the folder has an open
 * task, so empty branches are dropped.
 */
export function buildTree(app: App, folder: TFolder, openStatuses: Set<string>): FolderNode | null {
	const folders: FolderNode[] = [];
	const files: FileNode[] = [];
	let count = 0;
	let noteCount = 0;

	for (const child of folder.children) {
		if (child instanceof TFolder) {
			const node = buildTree(app, child, openStatuses);
			if (node) {
				folders.push(node);
				count += node.count;
				noteCount += node.noteCount;
			}
		} else if (child instanceof TFile && child.extension === "md") {
			const open = countOpenTasks(app, child, openStatuses);
			if (open > 0) {
				files.push({ kind: "file", file: child, count: open });
				count += open;
				noteCount++;
			}
		}
	}

	if (folders.length === 0 && files.length === 0) return null;

	// Same order as the file explorer's default: folders first, then notes, by name.
	folders.sort((a, b) => collator.compare(a.folder.name, b.folder.name));
	files.sort((a, b) => collator.compare(a.file.basename, b.file.basename));

	return { kind: "folder", folder, count, noteCount, children: [...folders, ...files] };
}

/** Paths of every folder in the tree, the root excluded. */
export function folderPaths(root: FolderNode): string[] {
	const paths: string[] = [];
	const walk = (node: FolderNode) => {
		for (const child of node.children) {
			if (child.kind === "folder") {
				paths.push(child.folder.path);
				walk(child);
			}
		}
	};
	walk(root);
	return paths;
}
