import adapter from '@sveltejs/adapter-auto';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The SvelteKit options (adapter, the `$brand` alias, runes mode) live in the
// sveltekit() call below: SvelteKit 3 no longer reads svelte.config.js.
export default defineConfig({
	// bits-ui (under the stock shadcn-svelte components), svelte-sonner and
	// mode-watcher (under the Toaster) ship .svelte files, which Node's SSR
	// loader can't read if Vite externalizes them in dev.
	ssr: { noExternal: ['bits-ui', 'svelte-sonner', 'mode-watcher'] },
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter(),

			alias: { $brand: fileURLToPath(new URL('./src/lib', import.meta.url)) }
		})
	]
});
