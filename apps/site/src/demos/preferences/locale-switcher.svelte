<script lang="ts">
	import LocaleSwitcher from "@hmziqrs/brand-svelte/components/locale-switcher.svelte";

	let chosen = $state("none");

	function choose(event: MouseEvent) {
		const item = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-slot="locale-switcher-item"]') : null;
		if (!item) return;
		event.preventDefault();
		chosen = item.lang;
		(event.currentTarget as HTMLDetailsElement).open = false;
	}
</script>

<div class="flex flex-col items-start gap-3" data-demo="locale-switcher">
	<LocaleSwitcher path="/docs/components/preferences/" hrefFor={() => "#locale-switcher"} align="start" onclick={choose} />
	<p class="text-sm text-muted-foreground">Chosen language: <span data-chosen>{chosen}</span></p>
</div>
