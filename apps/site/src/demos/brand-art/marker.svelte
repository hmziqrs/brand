<script lang="ts">
	import Marker from "@hmziqrs/brand-svelte/components/marker.svelte";
</script>

<ul class="flex flex-col gap-3 text-sm">
	<li class="flex items-center gap-2"><Marker filled /> Shipped</li>
	<li class="flex items-center gap-2"><Marker /> In review</li>
	<li class="flex items-center gap-2"><Marker /> Planned</li>
</ul>
