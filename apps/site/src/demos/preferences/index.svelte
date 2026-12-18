<script lang="ts">
	import LocaleSwitcher from "@hmziqrs/brand-svelte/components/locale-switcher.svelte";
	import ThemeToggle from "@hmziqrs/brand-svelte/components/theme-toggle.svelte";

	let chosen = $state("none");

	function choose(event: MouseEvent) {
		const item = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-slot="locale-switcher-item"]') : null;
		if (!item) return;
		event.preventDefault();
		chosen = item.lang;
		(event.currentTarget as HTMLDetailsElement).open = false;
	}
</script>

<div class="flex flex-col items-start gap-3" data-demo="index">
	<div class="flex flex-wrap items-center gap-2">
		<ThemeToggle />
		<LocaleSwitcher path="/docs/components/preferences/" hrefFor={() => "#"} onclick={choose} />
	</div>
	<p class="text-sm text-muted-foreground">Chosen language: <span data-chosen>{chosen}</span></p>
</div>
