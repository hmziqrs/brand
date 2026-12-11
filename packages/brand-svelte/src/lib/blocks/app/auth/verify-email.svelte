<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import Notice from "$brand/components/notice.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { cn } from "$brand/utils.js";
	import { InputOTP, InputOTPGroup, InputOTPSlot } from "$brand/ui/input-otp/index.js";
	import type { FormResult } from "./types.js";
	import type { VerifyEmailProps } from "@hmziqrs/brand-core/props";

	let {
		email,
		status = "sent",
		result,
		pending = false,
		resendAfter,
		codeLength = 6,
		continueHref,
		class: className,
	}: VerifyEmailProps & { result?: FormResult; class?: string } = $props();

	let code = $state("");
	let root = $state<HTMLDivElement | null>(null);
	let notice = $state<HTMLDivElement | null>(null);
	const uid = $props.id();
	const codeId = `${uid}-code`;

	const busy = $derived(pending || status === "verifying");

	let inBrowser = $state(false);
	let remaining = $state(0);
	let resetTick = $state(0);
	$effect(() => {
		inBrowser = true;
		void resetTick;
		if (!resendAfter) return;
		remaining = resendAfter;
		const timer = setInterval(() => {
			if (remaining <= 1) {
				remaining = 0;
				clearInterval(timer);
				return;
			}
			remaining -= 1;
		}, 1000);
		return () => clearInterval(timer);
	});
	const counting = $derived(inBrowser && remaining > 0);

	$effect(() => {
		if (result && !result.field) {
			code = "";
			notice?.focus();
			return;
		}
		root?.querySelector<HTMLElement>("input")?.focus();
	});
</script>

<div bind:this={root} data-slot="verify-email" class={cn("flex flex-col gap-4", className)}>
	{#if status === "verified"}
		<Notice tone="success" title="Your email is verified">Welcome aboard.</Notice>
		{#if continueHref}
			<Button href={continueHref} class="mt-2">Continue</Button>
		{/if}
	{:else}
		{#if result && !result.field}
			<div bind:this={notice} tabindex="-1">
				<Notice tone="destructive" title={result.message} />
			</div>
		{/if}

		{#if status === "expired"}
			<Notice tone="warning" title="That code has expired">Send a new one and try again.</Notice>
			<Button type="submit" name="resend" value="1" class="mt-2" disabled={pending}>
				{#if pending}
					<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
					Sending…
				{:else}
					Send a new code
				{/if}
			</Button>
		{:else}
			<p class="text-sm text-muted-foreground">
				We sent a {codeLength}-digit code to {email}. Enter it below.
			</p>
			<div class="flex flex-col gap-2">
				<label class="text-sm font-medium" for={codeId}>Code</label>
				<InputOTP
					inputId={codeId}
					name="code"
					maxlength={codeLength}
					bind:value={code}
					disabled={busy}
					aria-invalid={result && !result.field ? true : undefined}
					onComplete={() => root?.closest("form")?.requestSubmit()}
				>
					{#snippet children({ cells })}
						<InputOTPGroup>
							{#each cells as cell, at (at)}
								<InputOTPSlot {cell} class="size-11 text-base" />
							{/each}
						</InputOTPGroup>
					{/snippet}
				</InputOTP>
			</div>
			<Button type="submit" class="mt-2" disabled={busy}>
				{#if busy}
					<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
					Verifying…
				{:else}
					Verify email
				{/if}
			</Button>
			<Button
				type="submit"
				variant="outline"
				name="resend"
				value="1"
				disabled={busy || counting}
				onclick={() => resendAfter && (resetTick += 1)}
			>
				{#if counting}Send again in {remaining}s{:else}Send the code again{/if}
			</Button>
		{/if}
	{/if}
</div>
