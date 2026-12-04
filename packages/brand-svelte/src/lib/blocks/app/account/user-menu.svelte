<script lang="ts">
	import * as DropdownMenu from "$brand/ui/dropdown-menu/index.js";
	import * as Avatar from "$brand/ui/avatar/index.js";
	import { useSidebar } from "$brand/ui/sidebar/index.js";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import { cn } from "$brand/utils.js";
	import type { Theme, UserMenuItem } from "./types.js";
	import type { Snippet } from "svelte";
	import type { UserMenuProps } from "@hmziq/brand-core/props";
	import { getTheme, setTheme } from "@hmziq/brand-core/theme";

	let {
		user,
		items = [],
		theme = "system",
		themeChoice = false,
		onThemeChange,
		signOut,
		class: className,
	}: UserMenuProps & {
		items?: UserMenuItem[];
		onThemeChange?: (theme: Theme) => void;
		signOut?: Snippet;
		class?: string;
	} = $props();

	// Inside the sidebar these links render in the mobile sheet and close it, but the menu's items
	// are portaled outside the sheet, so only a component inside the provider can reach its context.
	const sidebar = useSidebar();
	const closeMobile = () => sidebar?.setOpenMobile(false);

	let picked = $state<Theme>(theme);

	$effect(() => {
		picked = themeChoice ? getTheme().mode : theme;
	});

	const pickTheme = (value: Theme) => {
		picked = value;
		if (themeChoice) {
			setTheme(value);
			document.dispatchEvent(new CustomEvent("theme-change", { detail: { theme: value } }));
		}
		onThemeChange?.(value);
	};

	const initials = $derived(
		user.name
			.split(/\s+/)
			.filter(Boolean)
			.map((part) => part[0])
			.slice(0, 2)
			.join("")
			.toUpperCase(),
	);

	// A menu item rendered as a link: the stock item's classes, written out because a child
	// snippet takes the styling with it. Tailwind needs each class whole in source.
	const itemClass =
		"focus:bg-accent focus:text-accent-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-sm outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<button
				{...props}
				data-slot="user-menu"
				aria-label={user.name}
				class={cn(
					"flex h-12 w-full items-center gap-3 rounded-md p-2 text-left text-sm outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-0!",
					className,
				)}
			>
				<Avatar.Root class="size-8">
					{#if user.avatarUrl}
						<Avatar.Image src={user.avatarUrl} alt={user.name} />
					{/if}
					<Avatar.Fallback>{initials}</Avatar.Fallback>
				</Avatar.Root>
				<span class="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
					<span class="truncate font-medium">{user.name}</span>
					<span class="truncate text-xs text-muted-foreground">{user.email}</span>
				</span>
				<ChevronsUpDown
					class="lucide ml-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
				/>
			</button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="top" align="end" class="w-60">
		<DropdownMenu.Label class="font-normal text-foreground">
			<p class="truncate text-sm font-medium">{user.name}</p>
			<p class="truncate text-xs">{user.email}</p>
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		{#each items as entry (entry.href)}
			<DropdownMenu.Item onSelect={closeMobile}>
				{#snippet child({ props })}
					<a href={entry.href} {...props} class={itemClass}>
						{#if entry.icon}
							<entry.icon class="lucide" />
						{/if}
						{entry.label}
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/each}
		{#if items.length && (themeChoice || onThemeChange)}
			<DropdownMenu.Separator />
		{/if}
		{#if themeChoice || onThemeChange}
			<DropdownMenu.Sub>
				<DropdownMenu.SubTrigger>Theme</DropdownMenu.SubTrigger>
				<DropdownMenu.SubContent class="w-36">
					<DropdownMenu.RadioGroup value={picked} onValueChange={(value) => pickTheme(value as Theme)}>
						<DropdownMenu.RadioItem value="light">Light</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="dark">Dark</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="system">System</DropdownMenu.RadioItem>
					</DropdownMenu.RadioGroup>
				</DropdownMenu.SubContent>
			</DropdownMenu.Sub>
		{/if}
		{#if signOut}
			<DropdownMenu.Separator />
			{@render signOut()}
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
