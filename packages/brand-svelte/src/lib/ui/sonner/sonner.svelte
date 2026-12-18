<script lang="ts">
	import { untrack } from "svelte";
	import { getTheme, onThemeChange, type ThemeState } from "@hmziqrs/brand-core/theme";
	import { Toaster as Sonner, type ToasterProps as SonnerProps } from "svelte-sonner";
	import { claimToaster, isToasterOwner } from "./toaster-owner.svelte.js";
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
	import InfoIcon from '@lucide/svelte/icons/info';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';

	let { id, dir, position, ...restProps }: SonnerProps = $props();

	let theme = $state<ThemeState>(getTheme());
	$effect(() => onThemeChange((state) => { theme = state; }));

	let documentRtl = $state(false);
	$effect(() => {
		const root = document.documentElement;
		const sync = () => {
			documentRtl = getComputedStyle(root).direction === "rtl";
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(root, { attributes: true, attributeFilter: ["dir"] });
		return () => observer.disconnect();
	});
	const resolvedDir = $derived(dir ?? (documentRtl ? "rtl" : "ltr"));
	const resolvedPosition = $derived(position ?? (documentRtl ? "bottom-left" : "bottom-right"));

	const token = Symbol("toaster");
	const owner = $derived(Boolean(id) || isToasterOwner(token));
	$effect(() => (id ? undefined : untrack(() => claimToaster(token))));
</script>

{#if owner}
<Sonner
	data-slot="toaster"
	theme={theme.resolved}
	class="toaster group"
	style="--normal-bg: var(--color-popover); --normal-text: var(--color-popover-foreground); --normal-border: var(--color-border);"
	toastOptions={{
		classes: {
			toast: "cn-toast",
			description: "text-muted-foreground!",
		},
	}}
	{id}
	dir={resolvedDir}
	position={resolvedPosition}
	{...restProps}
>
	{#snippet loadingIcon()}
		<Loader2Icon class="lucide size-4 animate-spin motion-reduce:animate-none" />
	{/snippet}
	{#snippet successIcon()}
		<CircleCheckIcon class="lucide size-4" />
	{/snippet}
	{#snippet errorIcon()}
		<OctagonXIcon class="lucide size-4" />
	{/snippet}
	{#snippet infoIcon()}
		<InfoIcon class="lucide size-4" />
	{/snippet}
	{#snippet warningIcon()}
		<TriangleAlertIcon class="lucide size-4" />
	{/snippet}
</Sonner>
{/if}
