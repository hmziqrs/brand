<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import {
		DEFAULT_ASK_AI_INTENT,
		aiProviders,
		askAiHref,
		askAiLabel,
		askAiOrder,
		askAiPrompt,
		resolveAskAiUrl,
	} from "@hmziqrs/brand-core/ask-ai";
	import type { AskAiBarProps, AskAiEventDetail } from "@hmziqrs/brand-core/props";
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

	type CopyState = "idle" | "copied" | "failed";

	const locale = $derived(brandLocale());

	let {
		url,
		title,
		intent = DEFAULT_ASK_AI_INTENT,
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
	const uniqueProviders = $derived([...new Set(providers)]);
	const items = $derived(
		uniqueProviders.map((id) => ({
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
	const statusBase = "sr-only data-[visible]:not-sr-only data-[visible]:text-xs data-[visible]:text-muted-foreground";

	let promptState = $state<CopyState>("idle");
	let mdState = $state<CopyState>("idle");
	let mdBusy = $state(false);
	let statusText = $state("");
	let statusVisible = $state(false);

	const promptText = $derived(promptState === "copied" ? copiedLabel : promptState === "failed" ? copyFailedLabel : copyPromptLabel);
	const mdText = $derived(mdState === "copied" ? copiedLabel : mdState === "failed" ? copyFailedLabel : copyMarkdownLabel);

	let promptTimer: ReturnType<typeof setTimeout> | undefined;
	let mdTimer: ReturnType<typeof setTimeout> | undefined;
	let statusTimer: ReturnType<typeof setTimeout> | undefined;
	let mdController: AbortController | undefined;
	let destroyed = false;

	$effect(() => {
		destroyed = false;
		return () => {
			destroyed = true;
			if (promptTimer) clearTimeout(promptTimer);
			if (mdTimer) clearTimeout(mdTimer);
			if (statusTimer) clearTimeout(statusTimer);
			mdController?.abort();
			mdController = undefined;
		};
	});

	function emit(target: EventTarget | null, detail: AskAiEventDetail) {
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

	function isModifiedClick(event: MouseEvent): boolean {
		return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
	}

	function announceStatus(message: string, visible: boolean, duration: number) {
		if (statusTimer) clearTimeout(statusTimer);
		statusText = message;
		statusVisible = visible && message.length > 0;
		statusTimer = setTimeout(() => {
			statusText = "";
			statusVisible = false;
			statusTimer = undefined;
		}, duration);
	}

	function resetPromptLater() {
		if (promptTimer) clearTimeout(promptTimer);
		promptTimer = setTimeout(() => {
			promptState = "idle";
			promptTimer = undefined;
		}, 2000);
	}

	function resetMdLater() {
		if (mdTimer) clearTimeout(mdTimer);
		mdTimer = setTimeout(() => {
			mdState = "idle";
			mdTimer = undefined;
		}, 2000);
	}

	function isHtmlResponse(response: Response): boolean {
		const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
		return contentType.includes("text/html") || contentType.includes("application/xhtml+xml");
	}

	function restoreButtonFocus(button: HTMLButtonElement | null, hadFocus: boolean) {
		if (!hadFocus || !button || typeof document === "undefined") return;
		queueMicrotask(() => {
			if (!destroyed && button.isConnected && document.activeElement === document.body) button.focus();
		});
	}

	async function handleCopyPrompt(event: MouseEvent) {
		const target = event.currentTarget;
		const ok = await writeClipboard(resolvedPrompt);
		if (destroyed) return;
		const message = ok ? copiedLabel : copyFailedLabel;
		promptState = ok ? "copied" : "failed";
		announceStatus(message, false, 2000);
		if (ok) emit(target, { provider: "prompt", action: "copy", url: targetUrl });
		resetPromptLater();
	}

	async function handleCopyMarkdown(event: MouseEvent) {
		if (!resolvedMarkdownUrl) return;
		const target = event.currentTarget;
		const button = target instanceof HTMLButtonElement ? target : null;
		const hadFocus = button !== null && typeof document !== "undefined" && document.activeElement === button;
		mdController?.abort();
		const controller = new AbortController();
		mdController = controller;
		mdBusy = true;
		try {
			const response = await fetch(resolvedMarkdownUrl, { signal: controller.signal });
			if (!response.ok || isHtmlResponse(response)) throw new Error("fetch failed");
			const text = await response.text();
			if (text.trim().length === 0) throw new Error("empty markdown");
			if (destroyed || controller.signal.aborted) return;
			const ok = await writeClipboard(text);
			if (destroyed || controller.signal.aborted) return;
			const message = ok ? copiedLabel : copyFailedLabel;
			mdState = ok ? "copied" : "failed";
			announceStatus(message, false, 2000);
			if (ok) emit(target, { provider: "markdown", action: "copy", url: targetUrl });
		} catch {
			if (destroyed || controller.signal.aborted) return;
			mdState = "failed";
			announceStatus(copyFailedLabel, false, 2000);
		} finally {
			if (!destroyed && !controller.signal.aborted && mdController === controller) {
				mdController = undefined;
				mdBusy = false;
				resetMdLater();
				restoreButtonFocus(button, hadFocus);
			}
		}
	}

	async function handleProviderClick(item: (typeof items)[number], event: MouseEvent) {
		const target = event.currentTarget;
		if (item.prefillsQuery) {
			emit(target, { provider: item.id, action: "open", url: targetUrl });
			return;
		}
		if (isModifiedClick(event)) {
			emit(target, { provider: item.id, action: "open", url: targetUrl });
			const ok = await writeClipboard(resolvedPrompt);
			if (destroyed) return;
			announceStatus(ok ? geminiHint : copyFailedLabel, true, 4000);
			return;
		}
		event.preventDefault();
		const ok = await writeClipboard(resolvedPrompt);
		if (destroyed) return;
		emit(target, { provider: item.id, action: "open", url: targetUrl });
		const opened = typeof window !== "undefined" ? window.open(item.href, "_blank", "noopener,noreferrer") : null;
		announceStatus(ok ? geminiHint : copyFailedLabel, true, opened === null ? 6000 : 4000);
	}
</script>

{#snippet actionItems(includePrompt: boolean)}
	{#each items as item (item.id)}
		<a
			href={item.href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={item.on}
			title={item.on}
			data-ask-ai-provider={item.id}
			data-ask-ai-url={targetUrl}
			data-ask-ai-copy-open={item.prefillsQuery ? undefined : resolvedPrompt}
			data-hint={item.prefillsQuery ? undefined : geminiHint}
			data-label-failed={item.prefillsQuery ? undefined : copyFailedLabel}
			class={actionClass}
			onclick={(event) => void handleProviderClick(item, event)}
		>
			{item.name}
		</a>
	{/each}
	{#if includePrompt}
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
	{/if}
	{#if resolvedMarkdownUrl}
		<button
			type="button"
			class={actionClass}
			data-ask-ai-copy-md={resolvedMarkdownUrl}
			data-ask-ai-url={targetUrl}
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
{/snippet}

{#if variant === "bar"}
	<div {...rest} data-slot="ask-ai-bar" data-variant={variant} class={cn("flex flex-col gap-3 border-t pt-6", className)}>
		<p class={recipes.type.label}>{label}</p>
		<div class="flex flex-wrap items-center gap-2">
			{@render actionItems(true)}
		</div>
		<span data-ask-ai-status="" data-visible={statusVisible ? "" : undefined} aria-live="polite" class={statusBase}>{statusText}</span>
	</div>
{:else if variant === "compact"}
	<div {...rest} data-slot="ask-ai-bar" data-variant={variant} role="group" aria-label={label} class={cn("flex flex-wrap items-center gap-2", className)}>
		{@render actionItems(false)}
		<span data-ask-ai-status="" data-visible={statusVisible ? "" : undefined} aria-live="polite" class={cn(statusBase, "data-[visible]:basis-full")}>{statusText}</span>
	</div>
{:else if items.length > 0}
	<p {...rest} data-slot="ask-ai-bar" data-variant={variant} class={cn("text-sm text-muted-foreground", className)}>
		{sentenceLabel}{" "}{#each sentence as part, i (i)}{#if part.item}<a
			href={part.item.href}
			target="_blank"
			rel="noopener noreferrer"
			title={part.item.on}
			data-ask-ai-provider={part.item.id}
			data-ask-ai-url={targetUrl}
			data-ask-ai-copy-open={part.item.prefillsQuery ? undefined : resolvedPrompt}
			data-hint={part.item.prefillsQuery ? undefined : geminiHint}
			data-label-failed={part.item.prefillsQuery ? undefined : copyFailedLabel}
			class={inlineClass}
			onclick={(event) => part.item && void handleProviderClick(part.item, event)}
		>{part.item.name}</a>{:else}{part.text}{/if}{/each}.<span data-ask-ai-status="" data-visible={statusVisible ? "" : undefined} aria-live="polite" class={cn(statusBase, "data-[visible]:ms-2")}>{statusText}</span>
	</p>
{/if}
