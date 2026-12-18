<script lang="ts">
	let { data } = $props();

	const entry = $derived(data.entry);
</script>

<entry.Content />
