<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import Notice from "$brand/components/notice.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import { cn } from "$brand/utils.js";
	import AuthField from "./auth-field.svelte";
	import PasswordInput from "./password-input.svelte";
	import ProviderButtons from "./provider-buttons.svelte";
	import type { FormResult, Provider } from "./types.js";

	let {
		result,
		pending = false,
		/** The email as the page knows it: handed back after a failed sign-in. */
		values,
		providers = [],
		links,
		class: className,
	}: {
		result?: FormResult;
		pending?: boolean;
		values?: { email?: string };
		providers?: Provider[];
		links: { signUp?: string; forgotPassword?: string };
		class?: string;
	} = $props();

	let email = $derived(values?.email ?? "");
	let password = $state("");

	let root = $state<HTMLDivElement>(null!);
	let passwordRef = $state<HTMLInputElement>(null!);

	const emailError = $derived(result?.field === "email" ? result.message : undefined);
	const passwordError = $derived(result?.field === "password" ? result.message : undefined);

	$effect(() => {
		if (result?.field) {
			root.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
			return;
		}
		if (result) {
			password = "";
			passwordRef?.focus();
			return;
		}
		root.querySelector<HTMLElement>("input")?.focus();
	});
</script>

<div bind:this={root} data-slot="sign-in-form" class={cn("flex flex-col gap-4", className)}>
	{#if result && !result.field}
		<Notice tone="destructive" title={result.message} />
	{/if}

	{#if providers.length > 0}
		<ProviderButtons {providers} />
		<div class="flex items-center gap-3" aria-hidden="true">
			<span class="h-px flex-1 bg-border"></span>
			<span class="text-xs text-muted-foreground">or</span>
			<span class="h-px flex-1 bg-border"></span>
		</div>
	{/if}

	<AuthField label="Email" for="email" error={emailError}>
		<Input
			id="email"
			name="email"
			type="email"
			bind:value={email}
			autocomplete="email"
			placeholder="you@example.com"
			disabled={pending}
			aria-invalid={emailError ? true : undefined}
			aria-describedby={emailError ? "email-error" : undefined}
		/>
	</AuthField>

	<AuthField label="Password" for="password" error={passwordError}>
		<!-- The snippet must sit directly under AuthField to reach it as a
			prop: Svelte 5 scopes a snippet declared inside a block to that
			block, so the link's condition lives inside it instead. -->
		{#snippet beside()}
			{#if links.forgotPassword}
				<a href={links.forgotPassword} class="text-sm text-primary underline underline-offset-4 hover:underline">
					Forgot your password?
				</a>
			{/if}
		{/snippet}
		<PasswordInput
			id="password"
			name="password"
			autocomplete="current-password"
			bind:ref={passwordRef}
			bind:value={password}
			disabled={pending}
			aria-invalid={passwordError ? true : undefined}
			aria-describedby={passwordError ? "password-error" : undefined}
		/>
	</AuthField>

	<Button type="submit" class="mt-2" disabled={pending}>
		{#if pending}
			<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
			Signing in…
		{:else}
			Sign in
		{/if}
	</Button>

	{#if links.signUp}
		<p class="text-sm text-muted-foreground">
			Don't have an account?
			<a href={links.signUp} class="text-primary underline underline-offset-4 hover:underline">Create one</a>
		</p>
	{/if}
</div>
