<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/brand-utils.js";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import CopyRow from "$brand/components/copy-row.svelte";
	import Tag from "$brand/components/tag.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import Checks from "./checks.svelte";
	import { brandkit_kit_install_package_manager } from "$paraglide/messages/brandkit_kit_install_package_manager.js";
	import { brandkit_kit_install_version } from "$paraglide/messages/brandkit_kit_install_version.js";
	import type { InstallBlockProps } from "@hmziqrs/brand-core/props";

	let {
		commands,
		items,
		version,
		docs,
		labels,
		oncopy,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class" | "oncopy"> & InstallBlockProps & { class?: string } = $props();

	let pm = $state<string | null>(null);
	const current = $derived(commands.find(([manager]) => manager === pm) ?? commands[0]);
	const packageManager = $derived(labels?.packageManager ?? brandkit_kit_install_package_manager());
	const versionText = $derived(version ? brandkit_kit_install_version({ version }) : undefined);
	const external = (href: string) => /^https?:\/\//i.test(href);
</script>

<div {...rest} data-slot="install-block" class={cn("flex max-w-[52rem] flex-col gap-4", className)}>
	<div class="flex flex-wrap items-center gap-3">
		<TabStrip
			variant="segmented"
			driver="pressed"
			label={packageManager}
			value={current[0]}
			onvaluechange={(v) => (pm = v)}
			items={commands.map(([manager]) => ({ value: manager, label: manager }))}
		/>
		{#if versionText}<Tag tone="brand">{versionText}</Tag>{/if}
		{#if docs}<Button href={docs.href} variant="ghost" size="sm" target={docs.external || external(docs.href) ? "_blank" : undefined} rel={docs.external || external(docs.href) ? "noopener noreferrer" : undefined}>{docs.label}</Button>{/if}
	</div>
	<CopyRow value={current[1]} kind="command" size="card" copy="label" oncopied={() => oncopy?.({ command: current[1], manager: current[0] })} />
	<Checks {items} />
</div>