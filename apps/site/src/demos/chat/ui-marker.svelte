<script lang="ts">
	import { Marker, MarkerContent, MarkerIcon } from "@hmziqrs/brand-svelte/ui/marker";
	import Info from "@lucide/svelte/icons/info";
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-4">
	<Marker>
		<MarkerIcon>
			<Info />
		</MarkerIcon>
		<MarkerContent>Explored 4 files</MarkerContent>
	</Marker>
	<Marker variant="border">
		<MarkerContent>Opened implementation notes</MarkerContent>
	</Marker>
	<Marker variant="separator">
		<MarkerContent>Today</MarkerContent>
	</Marker>
	<Marker role="status">
		<MarkerContent>Compacting conversation</MarkerContent>
	</Marker>
</div>
