<script lang="ts">
	import TopicChips from "@hmziqrs/brand-svelte/blocks/site/topic-chips.svelte";
	let value = $state("Design");
</script>

<TopicChips items={["Design", "Engineering", "Product"]} bind:value={value} labels={{ group: "Topics" }} />
