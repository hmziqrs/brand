<script lang="ts">
	import { NoResults } from "@hmziqrs/brand-svelte";

	let query = $state("accessibility");
</script>

<NoResults {query} onClear={() => (query = "")} />
