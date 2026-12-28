<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { aiProviders, askAiHref, askAiLabel, askAiOrder, askAiPrompt, resolveAskAiUrl } from "@hmziqrs/brand-core/ask-ai";
	import type { AskAiBarProps } from "@hmziqrs/brand-core/props";
	import { BRAND_EVENTS } from "@hmziqrs/brand-core/events";
	import * as recipes from "@hmziqrs/brand-core/recipes";
	import { brandLocale } from "$brand/i18n.js";
	import { cn } from "$brand/brand-utils.js";
	import { brandkit_kit_ask_ai_label } from "$paraglide/messages/brandkit_kit_ask_ai_label.js";
	import { brandkit_kit_ask_ai_on } from "$paraglide/messages/brandkit_kit_ask_ai_on.js";
	import { brandkit_kit_ask_ai_sentence } from "$paraglide/messages/brandkit_kit_ask_ai_sentence.js";
	import { brandkit_kit_ask_ai_copy_prompt } from "$paraglide/messages/brandkit_kit_ask_ai_copy_prompt.js";
	import { brandkit_kit_ask_ai_copy_markdown } from "$paraglide/messages/brandkit_kit_ask_ai_copy_markdown.js";
	import { brandkit_kit_ask_ai_view_markdown } from "$paraglide/messages/brandkit_kit_ask_ai_view_markdown.js";
	import { brandkit_kit_ask_ai_copy_failed } from "$paraglide/messages/brandkit_kit_ask_ai_copy_failed.js";
	import { brandkit_kit_ask_ai_gemini_hint } from "$paraglide/messages/brandkit_kit_ask_ai_gemini_hint.js";
	import { brandkit_common_copied } from "$paraglide/messages/brandkit_common_copied.js";

	type AskDetail = { provider: string; action: "open" | "copy"; url: string };
	type CopyState = "idle" | "copied" | "failed";

	const locale = brandLocale();

	let {
		url,
		title,
		intent = "site",
		prompt,
		variant = "bar",
		providers = askAiOrder,
		markdownUrl,
		llmsUrl,
		label: labelProp,
		labels,
		onask,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & AskAiBarProps & {
		class?: string;
		onask?: (detail: AskDetail) => void;
	} = $props();

	const label = $derived(labelProp ?? labels?.label ?? brandkit_kit_ask_ai_label());
	const onLabel = $derived(labels?.on ?? ((name: string) => brandkit_kit_ask_ai_on({ name })));
	const sentenceLabel = $derived(labels?.sentence ?? brandkit_kit_ask_ai_sentence());
	const copyPromptLabel = $derived(labels?.copyPrompt ?? brandkit_kit_ask_ai_copy_prompt());
	const copyMarkdownLabel = $derived(labels?.copyMarkdown ?? brandkit_kit_ask_ai_copy_markdown());
	const viewMarkdownLabel = $derived(labels?.viewMarkdown ?? brandkit_kit_ask_ai_view_markdown());
	const copiedLabel = $derived(labels?.copied ?? brandkit_common_copied());
	const copyFailedLabel = $derived(labels?.copyFailed ?? brandkit_kit_ask_ai_copy_failed());
	const geminiHint = $derived(labels?.geminiHint ?? brandkit_kit_ask_ai_gemini_hint());

	const trimmedMarkdown = $derived(markdownUrl?.trim());
	const resolvedMarkdownUrl = $derived(trimmedMarkdown !== undefined && trimmedMarkdown.length > 0 ? trimmedMarkdown : undefined);
	const targetUrl = $derived(resolveAskAiUrl({ url, markdownUrl: resolvedMarkdownUrl, llmsUrl }));
	const resolvedPrompt = $derived(askAiPrompt({ url, title, intent, prompt, markdownUrl: resolvedMarkdownUrl, llmsUrl }));
	const items = $derived(
		providers.map((id) => ({
			id,
			name: askAiLabel(id),
			on: onLabel(askAiLabel(id)),
			href: askAiHref(id, { url, title, intent, prompt: resolvedPrompt, markdownUrl: resolvedMarkdownUrl, llmsUrl }),
			prefillsQuery: aiProviders[id].prefillsQuery,
		})),
	);
	const sentence = $derived.by(() => {
		let index = 0;
		return new Intl.ListFormat(locale, { type: "disjunction", style: "long" })
			.formatToParts(items.map((item) => item.name))
			.map((part) => (part.type === "element" ? { item: items[index++], text: "" } : { item: undefined, text: part.value }));
	});

	const actionClass = cn(
		"inline-flex h-9 items-center gap-2 rounded-button border px-3 text-sm font-medium text-muted-foreground no-underline transition-colors hover:border-foreground/45 hover:text-foreground disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none",
		recipes.focusRing,
	);
	const inlineClass = cn(
		"rounded-control font-medium text-brand-ink underline underline-offset-3 transition-colors hover:text-foreground motion-reduce:transition-none",
		recipes.focusRing,
	);

	let promptState = $state<CopyState>("idle");
	let mdState = $state<CopyState>("idle");
	let mdBusy = $state(false);
	let statusText = $state("");

	const promptText = $derived(promptState === "copied" ? copiedLabel : promptState === "failed" ? copyFailedLabel : copyPromptLabel);
	const mdText = $derived(mdState === "copied" ? copiedLabel : mdState === "failed" ? copyFailedLabel : copyMarkdownLabel);

	let promptTimer: ReturnType<typeof setTimeout> | undefined;
	let mdTimer: ReturnType<typeof setTimeout> | undefined;
	let statusTimer: ReturnType<typeof setTimeout> | undefined;
	let mdController: AbortController | undefined;

	$effect(() => {
		return () => {
			if (promptTimer) clearTimeout(promptTimer);
			if (mdTimer) clearTimeout(mdTimer);
			if (statusTimer) clearTimeout(statusTimer);
			mdController?.abort();
			mdController = undefined;
		};
	});

	function emit(target: EventTarget | null, detail: AskDetail) {
		if (target && typeof CustomEvent === "function") {
			target.dispatchEvent(new CustomEvent(BRAND_EVENTS.AskAiBar.event, { bubbles: true, detail }));
		}
		onask?.(detail);
	}

	function writeClipboard(text: string): Promise<boolean> {
		if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
			return Promise.resolve(false);
		}
		return navigator.clipboard.writeText(text).then(
			() => true,
			() => false,
		);
	}

	function clearStatusLater() {
		if (statusTimer) clearTimeout(statusTimer);
		statusTimer = setTimeout(() => {
			statusText = "";
			statusTimer = undefined;
		}, 2000);
	}

	function resetPromptLater() {
		if (promptTimer) clearTimeout(promptTimer);
		promptTimer = setTimeout(() => {
			promptState = "idle";
			statusText = "";
			promptTimer = undefined;
		}, 2000);
	}

	function resetMdLater() {
		if (mdTimer) clearTimeout(mdTimer);
		mdTimer = setTimeout(() => {
			mdState = "idle";
			statusText = "";
			mdTimer = undefined;
		}, 2000);
	}

	async function handleCopyPrompt(event: MouseEvent) {
		const target = event.currentTarget;
		const ok = await writeClipboard(resolvedPrompt);
		promptState = ok ? "copied" : "failed";
		statusText = ok ? copiedLabel : copyFailedLabel;
		if (ok) emit(target, { provider: "prompt", action: "copy", url: targetUrl });
		resetPromptLater();
	}

	async function handleCopyMarkdown(event: MouseEvent) {
		if (!resolvedMarkdownUrl) return;
		const target = event.currentTarget;
		mdController?.abort();
		const controller = new AbortController();
		mdController = controller;
		mdBusy = true;
		try {
			const response = await fetch(resolvedMarkdownUrl, { signal: controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const text = await response.text();
			if (text.trim().length === 0) throw new Error("empty markdown");
			if (controller.signal.aborted) return;
			const ok = await writeClipboard(text);
			if (controller.signal.aborted) return;
			mdState = ok ? "copied" : "failed";
			statusText = ok ? copiedLabel : copyFailedLabel;
			if (ok) emit(target, { provider: "markdown", action: "copy", url: resolvedMarkdownUrl });
		} catch {
			if (controller.signal.aborted) return;
			mdState = "failed";
			statusText = copyFailedLabel;
		} finally {
			if (!controller.signal.aborted && mdController === controller) {
				mdController = undefined;
				mdBusy = false;
				resetMdLater();
			}
		}
	}

	function handleProviderClick(item: (typeof items)[number], event: MouseEvent) {
		if (!item.prefillsQuery) {
			void writeClipboard(resolvedPrompt).then((ok) => {
				statusText = ok ? geminiHint : copyFailedLabel;
				clearStatusLater();
			});
		}
		emit(event.currentTarget, { provider: item.id, action: "open", url: targetUrl });
	}
</script>

{#if variant === "bar"}
	<div {...rest} data-slot="ask-ai-bar" data-variant={variant} class={cn("flex flex-col gap-3 border-t pt-6", className)}>
		<p class={recipes.type.label}>{label}</p>
		<div class="flex flex-wrap items-center gap-2">
			{#each items as item (item.id)}
				<a
					href={item.href}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={item.on}
					title={item.prefillsQuery ? item.on : geminiHint}
					data-ask-ai-provider={item.id}
					data-ask-ai-url={targetUrl}
					data-ask-ai-copy-open={item.prefillsQuery ? undefined : resolvedPrompt}
					data-hint={item.prefillsQuery ? undefined : geminiHint}
					data-label-failed={item.prefillsQuery ? undefined : copyFailedLabel}
					class={actionClass}
					onclick={(event) => handleProviderClick(item, event)}
				>
					{item.name}
				</a>
			{/each}
			<button
				type="button"
				class={actionClass}
				data-ask-ai-copy-prompt={resolvedPrompt}
				data-ask-ai-url={targetUrl}
				data-ask-ai-provider="prompt"
				data-copied={promptState === "copied" ? "" : undefined}
				data-label-default={copyPromptLabel}
				data-label-copied={copiedLabel}
				data-label-failed={copyFailedLabel}
				onclick={handleCopyPrompt}
			>
				{promptText}
			</button>
			{#if resolvedMarkdownUrl}
				<button
					type="button"
					class={actionClass}
					data-ask-ai-copy-md={resolvedMarkdownUrl}
					data-ask-ai-url={resolvedMarkdownUrl}
					data-ask-ai-provider="markdown"
					data-copied={mdState === "copied" ? "" : undefined}
					data-label-default={copyMarkdownLabel}
					data-label-copied={copiedLabel}
					data-label-failed={copyFailedLabel}
					disabled={mdBusy}
					onclick={handleCopyMarkdown}
				>
					{mdText}
				</button>
				<a href={resolvedMarkdownUrl} target="_blank" rel="noopener noreferrer" class={actionClass}>
					{viewMarkdownLabel}
				</a>
			{/if}
		</div>
		<span data-ask-ai-status="" aria-live="polite" class="sr-only">{statusText}</span>
	</div>
{:else if variant === "compact"}
	<div {...rest} data-slot="ask-ai-bar" data-variant={variant} aria-label={label} class={cn("flex flex-wrap items-center gap-2", className)}>
		{#each items as item (item.id)}
			<a
				href={item.href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={item.on}
				title={item.prefillsQuery ? item.on : geminiHint}
				data-ask-ai-provider={item.id}
				data-ask-ai-url={targetUrl}
				data-ask-ai-copy-open={item.prefillsQuery ? undefined : resolvedPrompt}
				data-hint={item.prefillsQuery ? undefined : geminiHint}
				data-label-failed={item.prefillsQuery ? undefined : copyFailedLabel}
				class={actionClass}
				onclick={(event) => handleProviderClick(item, event)}
			>
				{item.name}
			</a>
		{/each}
		{#if resolvedMarkdownUrl}
			<button
				type="button"
				class={actionClass}
				data-ask-ai-copy-md={resolvedMarkdownUrl}
				data-ask-ai-url={resolvedMarkdownUrl}
				data-ask-ai-provider="markdown"
				data-copied={mdState === "copied" ? "" : undefined}
				data-label-default={copyMarkdownLabel}
				data-label-copied={copiedLabel}
				data-label-failed={copyFailedLabel}
				disabled={mdBusy}
				onclick={handleCopyMarkdown}
			>
				{mdText}
			</button>
			<a href={resolvedMarkdownUrl} target="_blank" rel="noopener noreferrer" class={actionClass}>
				{viewMarkdownLabel}
			</a>
		{/if}
		<span data-ask-ai-status="" aria-live="polite" class="sr-only">{statusText}</span>
	</div>
{:else}
	<p {...rest} data-slot="ask-ai-bar" data-variant={variant} class={cn("text-sm text-muted-foreground", className)}>
		{sentenceLabel}{" "}
		{#each sentence as part, i (i)}
			{#if part.item}<a
				href={part.item.href}
				target="_blank"
				rel="noopener noreferrer"
				title={part.item.prefillsQuery ? part.item.on : geminiHint}
				data-ask-ai-provider={part.item.id}
				data-ask-ai-url={targetUrl}
				data-ask-ai-copy-open={part.item.prefillsQuery ? undefined : resolvedPrompt}
				data-hint={part.item.prefillsQuery ? undefined : geminiHint}
				data-label-failed={part.item.prefillsQuery ? undefined : copyFailedLabel}
				class={inlineClass}
				onclick={(event) => part.item && handleProviderClick(part.item, event)}
			>{part.item.name}</a>{:else}{part.text}{/if}
		{/each}
		<span data-ask-ai-status="" aria-live="polite" class="sr-only">{statusText}</span>
	</p>
{/if}
