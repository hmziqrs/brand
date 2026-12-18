<script lang="ts">
	import Rings from "@hmziqrs/brand-svelte/components/rings.svelte";
	import Marker from "@hmziqrs/brand-svelte/components/marker.svelte";
</script>

<section class="relative flex min-h-56 w-full max-w-md flex-col justify-end gap-4 overflow-hidden rounded-card border bg-card p-6">
	<Rings placement="corner" seed="brand" />
	<div class="flex flex-col gap-1">
		<p class="text-lg font-medium">Starter</p>
		<p class="text-sm text-muted-foreground">For one person.</p>
	</div>
	<ul class="flex flex-col gap-2 text-sm">
		<li class="flex items-center gap-2"><Marker filled /> Three projects</li>
		<li class="flex items-center gap-2"><Marker /> Basic exports</li>
	</ul>
</section>
