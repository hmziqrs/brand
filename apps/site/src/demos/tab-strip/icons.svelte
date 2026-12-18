<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";
	import Archive from "@lucide/svelte/icons/archive";
	import Inbox from "@lucide/svelte/icons/inbox";
	import LayoutGrid from "@lucide/svelte/icons/layout-grid";
	import List from "@lucide/svelte/icons/list";
	import Send from "@lucide/svelte/icons/send";

	const folders = [
		{ value: "inbox", label: "Inbox", icon: Inbox, count: 4 },
		{ value: "sent", label: "Sent", icon: Send },
		{ value: "archive", label: "Archive", icon: Archive },
	];
	const views = [
		{ value: "list", label: "List", icon: List },
		{ value: "grid", label: "Grid", icon: LayoutGrid },
	];
	let folder = $state("inbox");
	let view = $state("list");
</script>

<div class="flex flex-col gap-4">
	<TabStrip variant="line" driver="pressed" label="Mail folders" items={folders} value={folder} onvaluechange={(next) => (folder = next)} />
	<TabStrip variant="segmented" driver="pressed" label="View" items={views} value={view} onvaluechange={(next) => (view = next)} />
</div>
