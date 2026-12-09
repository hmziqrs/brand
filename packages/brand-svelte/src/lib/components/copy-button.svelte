<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import Check from "@lucide/svelte/icons/check";
	import Copy from "@lucide/svelte/icons/copy";
	import { Button } from "$brand/ui/button/index.js";
	import * as Tooltip from "$brand/ui/tooltip/index.js";
	import type { CopyButtonProps } from "@hmziqrs/brand-core/props";

	const t = brandStrings();

	let {
		text,
		label,
		copy = t.code.copy,
		copied = t.code.copied,
		class: className,
		onCopied,
	}: CopyButtonProps & {
		class?: string;
		onCopied?: () => void;
	} = $props();

	let done = $state(false);

	function copyText() {
		navigator.clipboard?.writeText(text).then(
			() => {
				done = true;
				onCopied?.();
				window.setTimeout(() => (done = false), 2000);
			},
			() => {},
		);
	}
</script>

{#if label}
	<Button variant="outline" size="sm" data-slot="copy-button" data-copy-text={text} data-copied={done ? "" : undefined} onclick={copyText} class={cn("shrink-0", className)}>
		<Copy class="lucide group-data-[copied]/button:hidden" />
		<Check class="lucide hidden text-success group-data-[copied]/button:block" />
		<span class="grid">
			<span class="col-start-1 row-start-1 group-data-[copied]/button:invisible">{label}</span>
			<span class="invisible col-start-1 row-start-1 group-data-[copied]/button:visible">{copied}</span>
		</span>
	</Button>
{:else}
	<Tooltip.Provider>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} data-slot="copy-button" data-copy-text={text} data-copied={done ? "" : undefined} variant="ghost" size="icon-sm" aria-label={done ? copied : copy} onclick={copyText} class={cn("text-muted-foreground hover:text-foreground", className)}>
						<Copy class="lucide group-data-[copied]/button:hidden" />
						<Check class="lucide hidden text-success group-data-[copied]/button:block" />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>{done ? copied : copy}</Tooltip.Content>
		</Tooltip.Root>
	</Tooltip.Provider>
{/if}
