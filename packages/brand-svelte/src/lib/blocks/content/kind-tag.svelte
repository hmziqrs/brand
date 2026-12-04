<script lang="ts">
	import Tag from "$brand/components/tag.svelte";
	import type { KindTagProps } from "@hmziq/brand-core/props";
	import { KIND_TONE } from "@hmziq/brand-core/changelog";
	import type { HTMLAttributes } from "svelte/elements";

	let { kind, count, tone, ...rest }: KindTagProps & Omit<HTMLAttributes<HTMLSpanElement>, keyof KindTagProps> = $props();
</script>

<Tag tone={tone ?? KIND_TONE[kind]} data-kind={kind} {...rest}>
	{kind}
	{#if count !== undefined}{` ${count}`}{/if}
</Tag>
