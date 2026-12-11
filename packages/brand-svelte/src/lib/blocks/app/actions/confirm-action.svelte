<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import * as AlertDialog from "$brand/ui/alert-dialog/index.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import Notice from "$brand/components/notice.svelte";
	import { toast } from "svelte-sonner";
	import type { Snippet } from "svelte";
	import type { FormResult } from "$brand/blocks/app/auth/types.js";
	import { authFieldClass } from "$brand/blocks/app/auth/field-class.js";
	import type { ConfirmActionProps } from "@hmziqrs/brand-core/props";

	let {
		open = $bindable(false),
		trigger,
		title,
		description,
		confirmLabel,
		cancelLabel = "Cancel",
		tone = "destructive",
		confirmText,
		onConfirm,
		successMessage,
		class: className,
	}: Omit<ConfirmActionProps, "title" | "description"> & {
		trigger?: Snippet<[Record<string, unknown>]>;
		title: Snippet | string;
		description: Snippet | string;
		onConfirm: () => Promise<FormResult>;
		class?: string;
	} = $props();

	let typed = $state("");
	let pending = $state(false);
	let error = $state<string | undefined>();
	let inputRef = $state<HTMLInputElement | null>(null);
	let cancelRef = $state<HTMLButtonElement | null>(null);
	const uid = $props.id();
	const wordId = `${uid}-word`;
	const hintId = `${uid}-hint`;

	const typedOk = $derived(confirmText === undefined || typed === confirmText);

	function onOpenAutoFocus(event: Event) {
		typed = "";
		error = undefined;
		event.preventDefault();
		requestAnimationFrame(() => (confirmText ? inputRef : cancelRef)?.focus());
	}

	function onEscapeKeydown(event: KeyboardEvent) {
		if (pending) event.preventDefault();
	}

	function focusAfterClose() {
		requestAnimationFrame(() => {
			if (document.activeElement && document.activeElement !== document.body) return;
			const heading = document.querySelector("h1");
			if (heading instanceof HTMLElement) {
				heading.tabIndex = -1;
				heading.focus();
			}
		});
	}

	async function confirm() {
		if (pending || !typedOk) return;
		pending = true;
		error = undefined;
		try {
			const result = await onConfirm();
			if (result) {
				error = result.message;
				return;
			}
			open = false;
			if (successMessage) toast.success(successMessage);
		} catch (err) {
			error = err instanceof Error ? err.message : "Something went wrong. Try again.";
		} finally {
			pending = false;
		}
	}
</script>

<AlertDialog.Root bind:open>
	{#if trigger}
		<AlertDialog.Trigger>
			{#snippet child({ props })}
				{@render trigger(props)}
			{/snippet}
		</AlertDialog.Trigger>
	{/if}
	<AlertDialog.Content
		data-slot="confirm-action"
		class={className}
		onOpenAutoFocus={onOpenAutoFocus}
		onCloseAutoFocus={focusAfterClose}
		{onEscapeKeydown}
	>
		<AlertDialog.Header>
			<AlertDialog.Title>
				{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
			</AlertDialog.Title>
			<AlertDialog.Description>
				{#if typeof description === "string"}{description}{:else}{@render description()}{/if}
			</AlertDialog.Description>
			{#if confirmText}
				<div class="mt-2 flex flex-col gap-2 text-left">
					<label for={wordId} class="text-sm">
						Type <strong class="font-medium text-foreground">{confirmText}</strong> to confirm
					</label>
					<Input
						bind:ref={inputRef}
						class={authFieldClass}
						id={wordId}
						bind:value={typed}
						autocomplete="off"
						spellcheck={false}
						aria-describedby={hintId}
						onkeydown={(event) => {
							if (event.key !== "Enter") return;
							event.preventDefault();
							confirm();
						}}
					/>
					<p id={hintId} class="sr-only">
						The confirm button stays off until this matches.
					</p>
				</div>
			{/if}
		</AlertDialog.Header>
		{#if error}
			<Notice tone="destructive" title={error} />
		{/if}
		<AlertDialog.Footer>
			<AlertDialog.Cancel bind:ref={cancelRef} disabled={pending}>{cancelLabel}</AlertDialog.Cancel>
			<Button
				variant={tone === "destructive" ? "destructive" : "default"}
				disabled={pending || !typedOk}
				onclick={confirm}
			>
				{#if pending}
					<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
				{/if}
				{confirmLabel}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
