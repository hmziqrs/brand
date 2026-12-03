<script lang="ts">
	import { page } from '$app/state';
	import AppShell from '$brand/blocks/app/shell/app-shell.svelte';
	import UserMenu from '$brand/blocks/app/account/user-menu.svelte';
	import WorkspaceSwitcher from '$brand/blocks/app/account/workspace-switcher.svelte';
	import type { Theme } from '$brand/blocks/app/account/types.js';
	import type { NavGroup } from '$brand/blocks/app/shell/types.js';
	import { currentWorkspaceId, currentUser, workspaces } from '@hmziq/brand-core/app/demo-data';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import ChartNoAxesColumn from '@lucide/svelte/icons/chart-no-axes-column';
	import Settings from '@lucide/svelte/icons/settings';
	import Users from '@lucide/svelte/icons/users';
	import { Button } from '$brand/ui/button/index.js';
	import DemoStateSwitch from '#lib/demo-state-switch.svelte';
	import { readDemoState } from '#lib/demo-state.svelte.js';
	import { applyTheme } from '#lib/theme.svelte.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	let demoState = $derived(readDemoState(page.url.searchParams.get('state')));

	const groups: NavGroup[] = [
		{
			label: 'Workspace',
			items: [
				{ label: 'Overview', href: '/app/overview', icon: ChartNoAxesColumn },
				{ label: 'Members', href: '/app/members', icon: Users },
			],
		},
		{
			label: 'Account',
			items: [{ label: 'Settings', href: '/app/settings/profile', icon: Settings }],
		},
	];

	const switcherWorkspaces = workspaces.map((workspace) => ({ ...workspace, href: '/app/overview' }));

	let theme = $state<Theme>('dark');
	$effect(() => {
		try {
			const stored = localStorage.getItem('theme');
			if (stored === 'light' || stored === 'dark' || stored === 'system') theme = stored;
		} catch {
		}
	});
</script>

<AppShell nav={groups} currentPath={page.url.pathname} open={data.sidebarOpen}>
	{#snippet brand()}
		<WorkspaceSwitcher workspaces={switcherWorkspaces} currentId={currentWorkspaceId} />
	{/snippet}
	{#snippet account()}
		<UserMenu
			user={currentUser}
			items={[
				{ label: 'Settings', href: '/app/settings/profile' },
				{ label: 'Billing', href: '/app/settings/billing', icon: CreditCard },
			]}
			{theme}
			onThemeChange={(next) => {
				applyTheme(next);
				theme = next;
			}}
		>
			{#snippet signOut()}
				<form method="POST" action="/app/sign-out" class="p-1">
					<Button type="submit" variant="ghost" size="sm" class="w-full justify-start">Sign out</Button>
				</form>
			{/snippet}
		</UserMenu>
	{/snippet}
	{#snippet topbar()}
		<DemoStateSwitch />
	{/snippet}
	<!-- SvelteKit keeps a page mounted across a query-only navigation; keying remounts it on a state switch. -->
	{#key demoState}
		{@render children()}
	{/key}
</AppShell>
