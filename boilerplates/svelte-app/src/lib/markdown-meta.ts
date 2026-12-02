/* Closes two mdsvex gaps for core's Markdown plugins: fence meta dropped, and `{}<>` escaped before Shiki (docs/content-blocks.md, "Markdown"). */
type MdNode = {
	type?: string;
	tagName?: string;
	value?: string;
	meta?: string | null;
	properties?: Record<string, unknown>;
	data?: { hProperties?: Record<string, unknown>; meta?: string; [key: string]: unknown };
	children?: MdNode[];
};

const entities: [RegExp, string][] = [
	[/&lt;/g, '<'],
	[/&gt;/g, '>'],
	[/&#123;/g, '{'],
	[/&#125;/g, '}'],
];

const decode = (text: string) => entities.reduce((source, [entity, character]) => source.replace(entity, character), text);

export function fenceMetaRemark() {
	return (tree: MdNode) => {
		const walk = (node: MdNode) => {
			if (node.type === 'code') {
				if (node.meta) node.data = { ...node.data, hProperties: { ...node.data?.hProperties, dataMeta: node.meta } };
				if (node.value) node.value = decode(node.value);
			}
			for (const child of node.children ?? []) walk(child);
		};
		walk(tree);
	};
}

export function fenceMetaRehype() {
	return (tree: MdNode) => {
		const walk = (node: MdNode) => {
			if (node.type === 'element' && node.tagName === 'code' && typeof node.properties?.dataMeta === 'string') {
				node.data = { ...node.data, meta: node.properties.dataMeta };
				delete node.properties.dataMeta;
			}
			for (const child of node.children ?? []) walk(child);
		};
		walk(tree);
	};
}

export function fenceBracesRehype() {
	const entities = new Map([
		['{', '&#123;'],
		['}', '&#125;'],
		['<', '&lt;'],
		['>', '&gt;']
	]);
	return (tree: MdNode) => {
		const escapeChildren = (node: MdNode) => {
			node.children = (node.children ?? []).flatMap((child) => {
				if (child.type === 'text' && child.value && /[{}<>]/.test(child.value)) {
					return child.value
						.split(/([{}<>])/)
						.filter(Boolean)
						.map((part) =>
							entities.has(part)
								? ({ type: 'raw', value: entities.get(part) } as MdNode)
								: ({ type: 'text', value: part } as MdNode)
						);
				}
				if (child.children) escapeChildren(child);
				return [child];
			});
		};
		const walk = (node: MdNode) => {
			if (node.type === 'element' && node.tagName === 'pre') {
				escapeChildren(node);
				return;
			}
			for (const child of node.children ?? []) walk(child);
		};
		walk(tree);
	};
}
