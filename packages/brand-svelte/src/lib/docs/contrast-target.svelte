<script lang="ts">
	import type { Result } from "@hmziqrs/brand-core/color";
	import Tag from "$brand/components/tag.svelte";

	let { result }: { result: Result } = $props();
	const waived = $derived(result.pass && result.waived && result.ratio.light < result.min);
</script>

<Tag tone={!result.pass ? "destructive" : waived ? "warning" : "success"}>
	{result.min}:1{waived ? " · Light waived" : !result.pass ? " · Failed" : ""}
</Tag>
