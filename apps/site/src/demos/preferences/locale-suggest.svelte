<script lang="ts">
	import LocaleSuggest from "@hmziqrs/brand-svelte/components/locale-suggest.svelte";

	let chosen = $state("none");
</script>

<div class="flex min-h-24 flex-col gap-3" data-demo="locale-suggest">
	<LocaleSuggest
		path="/docs/components/preferences/"
		languages={["ar"]}
		floating={false}
		persist={false}
		navigate={() => undefined}
		track={(event, locale) => {
			if (event === "accepted") chosen = locale;
		}}
	/>
	<p class="text-sm text-muted-foreground">Chosen language: <span data-chosen>{chosen}</span></p>
</div>
