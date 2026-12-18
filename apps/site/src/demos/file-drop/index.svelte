<script lang="ts">
	import FileDrop from "@hmziqrs/brand-svelte/components/file-drop.svelte";
	import type { DropItem } from "@hmziqrs/brand-core/data";

	let items = $state<DropItem[]>([]);
	let nextId = 0;

	function add(files: File[]) {
		items = [...items, ...files.map((file) => ({ id: `file-${nextId++}`, name: file.name, size: file.size }))];
	}

	function remove(item: DropItem) {
		items = items.filter((current) => current.id !== item.id);
	}
</script>

<div class="flex w-full max-w-lg min-w-0 flex-col gap-3">
	<FileDrop hint="Add as many files as you need" {items} onfiles={add} onremove={remove} />
</div>
