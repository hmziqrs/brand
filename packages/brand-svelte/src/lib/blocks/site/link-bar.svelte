<script lang="ts">
	import CopyRow from "$brand/components/copy-row.svelte";
	import type { LinkBarProps } from "@hmziqrs/brand-core/props";

	let { url, label, labels, class: className, ...rest }: LinkBarProps & { class?: string } = $props();
</script>

<CopyRow {...rest} value={url} kind="url" size="card" width="fit" copy="label" labels={label !== undefined ? { copy: label } : labels} class={className} data-slot="link-bar" />
