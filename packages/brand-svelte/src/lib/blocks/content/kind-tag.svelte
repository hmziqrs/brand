<script lang="ts">
	import Tag from "$brand/components/tag.svelte";
	import type { KindTagProps } from "@hmziq/brand-core/props";
	import { kindTone, type ChangeKind } from "./types.js";

	let { kind, count, tone }: KindTagProps & { kind: ChangeKind } = $props();
</script>

<Tag tone={tone ?? kindTone[kind]}>
	{kind}
	{#if count !== undefined}{` ${count}`}{/if}
</Tag>
