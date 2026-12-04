<script lang="ts">
	import { themeInitScript } from "@hmziq/brand-core/theme";
	import type { ThemeInitProps } from "@hmziq/brand-core/props";
	import { brandSite } from "$brand/site.js";

	const config = brandSite();

	let {
		fallback = config.theme.default,
		key = config.theme.storageKey,
	}: ThemeInitProps = $props();
</script>

<svelte:head>{@html `<script data-slot="theme-init">${themeInitScript({ fallback, key })}<\/script>`}</svelte:head>
