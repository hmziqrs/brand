import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-bun';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import remarkGfm from 'remark-gfm';
import { callout } from '../../packages/brand-core/src/markdown/callout.js';
import { codeMeta } from '../../packages/brand-core/src/markdown/code-meta.js';
import { headingAnchor } from '../../packages/brand-core/src/markdown/heading-anchor.js';
import { table } from '../../packages/brand-core/src/markdown/table.js';
import { fenceMetaRemark, fenceMetaRehype, fenceBracesRehype } from './src/lib/markdown-meta.js';
import { fileURLToPath } from 'node:url';
import { brandLucide, brandTextures } from '@hmziqrs/brand-core/vite';
import { defineConfig } from 'vite';

const brand = fileURLToPath(new URL('../../packages/brand-svelte/src/lib', import.meta.url));

const markdown = mdsvex({
	extensions: ['.md'],
	highlight: false,
	remarkPlugins: [remarkGfm, fenceMetaRemark] as unknown as NonNullable<Parameters<typeof mdsvex>[0]>['remarkPlugins'],
	rehypePlugins: [
		fenceMetaRehype,
		headingAnchor,
		callout,
		codeMeta,
		table,
		fenceBracesRehype
	] as unknown as NonNullable<Parameters<typeof mdsvex>[0]>['rehypePlugins']
});

export default defineConfig({
	server: { fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
	ssr: { noExternal: ['bits-ui', 'svelte-sonner', 'mode-watcher', '@hmziqrs/brand-core'] },
	plugins: [
		tailwindcss(),
		brandLucide({ packages: ['@lucide/svelte'] }),
		brandTextures(),
		sveltekit({
			alias: {
				$brand: brand
			},
			extensions: ['.svelte', '.md'],
			preprocess: markdown,
			compilerOptions: {
				warningFilter: (w) => !(w.code === 'a11y_no_noninteractive_tabindex' && ['ui/message-scroller/message-scroller-viewport.svelte', 'components/code-block.svelte', 'styles/typeset.stories.svelte'].some((path) => (w.filename ?? '').endsWith(path))),
				runes: ({ filename }) => filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter()
		})
	]
});
