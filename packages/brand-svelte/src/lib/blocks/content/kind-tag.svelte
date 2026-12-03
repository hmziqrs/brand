<script lang="ts">
	import Tag from "$brand/components/tag.svelte";
	import type { Tone } from "@hmziq/brand-core/tones";
	import { kindTone, type ChangeKind } from "./types.js";

	let { kind, count, tone }: { kind: ChangeKind; count?: number; tone?: Tone } = $props();
</script>

<Tag tone={tone ?? kindTone[kind]}>
	{kind}
	{#if count !== undefined}{` ${count}`}{/if}
</Tag>
