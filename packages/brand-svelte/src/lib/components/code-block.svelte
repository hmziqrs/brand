<script lang="ts">
	import { brandkit_kit_code_versions } from "$paraglide/messages/brandkit_kit_code_versions.js";
	import { cn } from "$brand/brand-utils.js";
	import { loadCodeLanguage, tokenize, type CodeFile, type CodeLanguage } from "./code-tokenize.js";
	import CodeTokens from "./code-tokens.svelte";
	import CopyButton from "./copy-button.svelte";
	import TabStrip from "./tab-strip.svelte";
	import type { CodeBlockProps } from "@hmziqrs/brand-core/props";

	let {
		code = "",
		lang = "text",
		label,
		files,
		copy = true,
		langChip = false,
		labels,
		class: className,
		...rest
	}: CodeBlockProps & { lang?: CodeLanguage; files?: CodeFile[]; class?: string } = $props();

	let highlightVersion = $state(0);

	const versionsLabel = $derived(labels?.versions ?? brandkit_kit_code_versions());
	const list = $derived(files ?? [{ label: label ?? "", code, lang }]);
	const current = $derived(list[0]);
	const lines = $derived.by(() => {
		void highlightVersion;
		return tokenize(current.code, current.lang ?? "text");
	});
	const bar = $derived(Boolean(label || langChip));
	const tabs = $derived(files?.map((file, i) => ({ value: String(i), label: file.label })));
	const chip =
		"inline-flex h-5 items-center rounded-chip border border-border px-2 py-0 font-mono text-xs text-muted-foreground";

	$effect(() => {
		let cancelled = false;
		const langs = [...new Set(list.map((file) => file.lang ?? "text"))];
		void Promise.all(langs.map((l) => loadCodeLanguage(l))).then(
			(results) => {
				if (!cancelled && results.some(Boolean)) highlightVersion += 1;
			},
			() => {},
		);
		return () => {
			cancelled = true;
		};
	});

	const fileLines = (file: CodeFile) => {
		void highlightVersion;
		return tokenize(file.code, file.lang ?? "text");
	};
</script>

{#snippet codeLines(linesOf: ReturnType<typeof tokenize>)}
	<pre
		data-slot="code-panel"
		dir="ltr"
		tabindex="0"
		class="min-w-0 flex-1 overflow-x-auto px-4 py-4 font-mono [tab-size:2] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset text-code text-(--code-foreground)"
	><code>{#each linesOf as line, i (i)}<CodeTokens {line} />{#if i < linesOf.length - 1}{"\n"}{/if}{/each}</code></pre>
{/snippet}

<div data-slot="code-block" class={cn("relative overflow-hidden rounded-card border", className)} {...rest}>
	{#if files && tabs}
		<TabStrip variant="segmented" driver="panel" label={versionsLabel} items={tabs} value="0" class="gap-0 p-2">
			{#snippet panel(item)}
				{#each files as file, i (i)}
					{#if String(i) === item.value}
						<div class="flex items-start" dir="ltr">
							{@render codeLines(fileLines(file))}
							<div class="flex shrink-0 items-center gap-2 p-2">
								{#if langChip && file.lang}<span class={chip}>{file.lang}</span>{/if}
								{#if copy}<CopyButton text={file.code} class="rounded-card-inner" />{/if}
							</div>
						</div>
					{/if}
				{/each}
			{/snippet}
		</TabStrip>
	{:else}
		{#if bar}
			<div class="flex min-h-10 items-center justify-between gap-4 border-b py-1 ps-4 pe-1">
				<div class="flex min-w-0 items-center gap-3">
					{#if label}
						<span class="truncate text-xs text-muted-foreground">{label}</span>
					{/if}
					{#if langChip && current.lang}
						<span class={chip}>{current.lang}</span>
					{/if}
				</div>
				{#if copy}<CopyButton text={current.code} class="rounded-overlay-inner" />{/if}
			</div>
		{/if}
		<div dir="ltr" class={copy && !bar ? "flex items-start" : undefined}>
			{@render codeLines(lines)}
			{#if copy && !bar}
				<div class="shrink-0 p-2">
					<CopyButton text={current.code} class="rounded-card-inner" />
				</div>
			{/if}
		</div>
	{/if}
</div>
