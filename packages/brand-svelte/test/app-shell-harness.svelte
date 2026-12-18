<script lang="ts">
	import ChartNoAxesColumn from "@lucide/svelte/icons/chart-no-axes-column";
	import Settings from "@lucide/svelte/icons/settings";
	import Users from "@lucide/svelte/icons/users";
	import AppShell from "$brand/blocks/app/shell/app-shell.svelte";
	import AppPage from "$brand/blocks/app/shell/app-page.svelte";
	import AppPageHeader from "$brand/blocks/app/shell/app-page-header.svelte";
	import UserMenu from "$brand/blocks/app/account/user-menu.svelte";
	import WorkspaceSwitcher from "$brand/blocks/app/account/workspace-switcher.svelte";
	import type { Theme } from "$brand/blocks/app/account/types.js";
	import { demoUser, demoUserItems, demoWorkspaces } from "$brand/blocks/app/harness-data.js";
	import type { NavGroup } from "$brand/blocks/app/shell/types.js";
	import Tag from "$brand/components/tag.svelte";
	import { Button } from "$brand/ui/button/index.js";

	let theme = $state<Theme>("dark");

	const nav = $derived<NavGroup[]>([
		{
			label: "Workspace",
			items: [
				{ label: "Overview", href: "/app/overview", icon: ChartNoAxesColumn },
				{ label: "Members", href: "/app/members", icon: Users, badge: memberCount },
			],
		},
		{
			label: "Account",
			items: [{ label: "Settings", href: "/app/settings/profile", icon: Settings }],
		},
	]);
</script>

{#snippet memberCount()}
	<Tag tone="warning">3</Tag>
{/snippet}

{#snippet brand()}
	<WorkspaceSwitcher workspaces={demoWorkspaces} currentId="ws_paperplane" createHref="/app/settings/workspace" />
{/snippet}

{#snippet account()}
	<UserMenu user={demoUser} items={demoUserItems} {theme} onThemeChange={(next) => (theme = next)} />
{/snippet}

{#snippet topbar()}
	<Button size="sm">Invite people</Button>
{/snippet}

{#snippet page(title: string, description: string)}
	<AppPage>
		<AppPageHeader {title} {description} />
		<p class="mt-6 text-sm text-muted-foreground">The page's content starts under its header.</p>
	</AppPage>
{/snippet}

<AppShell {nav} currentPath="/app/members" {brand} {account} {topbar}>
	{@render page("Members", "People who can see this workspace.")}
</AppShell>
