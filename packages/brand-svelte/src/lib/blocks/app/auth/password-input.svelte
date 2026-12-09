<script lang="ts">
	import Eye from "@lucide/svelte/icons/eye";
	import EyeOff from "@lucide/svelte/icons/eye-off";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import { cn } from "$brand/utils.js";
	import type { HTMLInputAttributes } from "svelte/elements";
	import type { PasswordInputProps } from "@hmziqrs/brand-core/props";
	import { authFieldClass } from "./field-class.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		...rest
	}: PasswordInputProps & Omit<HTMLInputAttributes, keyof PasswordInputProps | "ref" | "class" | "type" | "files"> & { ref?: HTMLInputElement | null; class?: string } = $props();

	let shown = $state(false);
</script>

<div data-slot="password-input" class={cn("relative", className)}>
	<Input
		bind:ref
		bind:value
		type={shown ? "text" : "password"}
		class={`pr-12 ${authFieldClass}`}
		{...rest}
	/>
	<Button
		type="button"
		variant="ghost"
		size="icon-sm"
		class="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
		aria-pressed={shown}
		aria-label={shown ? "Hide password" : "Show password"}
		onclick={() => (shown = !shown)}
	>
		{#if shown}
			<EyeOff class="lucide" aria-hidden="true" />
		{:else}
			<Eye class="lucide" aria-hidden="true" />
		{/if}
	</Button>
</div>
