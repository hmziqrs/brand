<script lang="ts">
	import Glass from "@hmziqrs/brand-svelte/components/glass.svelte";
	import ShaderMaterial from "@hmziqrs/brand-svelte/components/shader-material.svelte";
</script>

<div class="relative isolate grid h-64 grid-cols-2 grid-rows-2 gap-3 overflow-hidden rounded-card border p-3">
	<ShaderMaterial preset="copper-sweep" rendering="image" class="absolute inset-0 -z-10" />
	<Glass grain class="flex items-end rounded-control p-4 text-sm font-medium">With grain</Glass>
	<Glass class="flex items-end rounded-control p-4 text-sm font-medium">Plain</Glass>
</div>
