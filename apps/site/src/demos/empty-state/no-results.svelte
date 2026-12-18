<script lang="ts">
	import NoResults from "@hmziqrs/brand-svelte/blocks/app/states/no-results.svelte";

	let query = $state("accessibility");
</script>

<NoResults {query} onClear={() => (query = "")} />
