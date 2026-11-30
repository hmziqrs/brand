import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const brand = fileURLToPath(new URL('../../packages/brand-svelte/src/lib', import.meta.url));

export default defineConfig({
	server: { fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
	resolve: { alias: { $brand: brand } },
	plugins: [tailwindcss(), svelte()]
});
