<script lang="ts">
	import { buttonVariants } from '$brand/ui/button/index.js';
	import { tabsListVariants } from '$brand/ui/tabs/tabs-list.svelte';
	import { cn } from '$brand/utils.js';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/svelte/accordion';
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle
	} from '@ui-sdk/svelte/alert-dialog';
	import { Button } from '@ui-sdk/svelte/button';
	import { Field, FieldLabel } from '@ui-sdk/svelte/field';
	import { Input } from '@ui-sdk/svelte/input';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@ui-sdk/svelte/select';
	import { Switch, SwitchThumb } from '@ui-sdk/svelte/switch';
	import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/svelte/tabs';
	import { channels, initialSettings, type Member, save, visibilities } from '../settings';

	const label = 'gap-2 text-sm leading-none font-medium flex items-center select-none';
	const field =
		'dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-md border bg-transparent px-2.5 py-1 text-base shadow-xs transition-[color,box-shadow] focus-visible:ring-3 md:text-sm w-full min-w-0 outline-none';
	const popup = 'bg-popover text-popover-foreground ring-foreground/10 m-0 min-w-36 rounded-md border-0 p-1 shadow-md ring-1 overflow-y-auto';
	const item =
		'data-highlighted:bg-accent data-highlighted:text-accent-foreground gap-2 rounded-sm px-2 py-1.5 text-sm relative flex w-full cursor-default items-center outline-hidden select-none';
	const tab =
		'gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium relative inline-flex h-[calc(100%_-_1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none dark:text-muted-foreground data-selected:bg-background data-selected:text-foreground data-selected:shadow-sm dark:data-selected:border-input dark:data-selected:bg-input/30';

	const settings = $state(initialSettings());
	let removing = $state<Member | null>(null);
	let isConfirming = $state(false);

	function choose(member: Member, action: string) {
		if (action === 'remove') {
			removing = member;
			isConfirming = true;
		} else {
			member.role = member.role === 'admin' ? 'member' : 'admin';
		}
	}

	function remove() {
		settings.members = settings.members.filter((member) => member.id !== removing?.id);
	}
</script>

<main class="mx-auto flex max-w-xl flex-col gap-6 p-6">
	<h1 class="text-2xl font-medium">Project settings</h1>
	<Tabs defaultValue="general" class="flex flex-col gap-2">
		<TabsList class={tabsListVariants({ class: 'h-9' })} aria-label="Settings">
			<TabsTab value="general" class={tab}>General</TabsTab>
			<TabsTab value="members" class={tab}>Members</TabsTab>
			<TabsTab value="notifications" class={tab}>Notifications</TabsTab>
		</TabsList>

		<TabsPanel value="general" class="flex flex-col gap-4 pt-4 text-sm outline-none">
			<Field class="flex flex-col gap-2">
				<FieldLabel class={label}>Project name</FieldLabel>
				<Input bind:value={settings.name} class={field} />
			</Field>
			<Select bind:value={settings.visibility} items={visibilities}>
				<div class="flex flex-col gap-2">
					<SelectLabel class={label}>Visibility</SelectLabel>
					<SelectTrigger
						class="border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-48 items-center justify-between gap-1.5 rounded-md border bg-transparent py-2 pr-2 pl-2.5 text-sm shadow-xs outline-none focus-visible:ring-3"
					>
						<SelectValue />
						<ChevronDownIcon class="lucide text-muted-foreground pointer-events-none size-4" />
					</SelectTrigger>
				</div>
				<SelectContent class={popup}>
					{#each visibilities as option (option.value)}
						<SelectItem value={option.value} class={item}>{option.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</TabsPanel>

		<TabsPanel value="members" class="pt-4 text-sm outline-none">
			<ul class="divide-y rounded-lg border">
				{#each settings.members as member (member.id)}
					<li class="flex items-center gap-3 px-3 py-2 text-sm">
						<span class="flex-1">{member.name}</span>
						<span class="text-muted-foreground">{member.role === 'admin' ? 'Admin' : 'Member'}</span>
						<Menu onAction={(action) => choose(member, action)}>
							<MenuTrigger class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label={`Actions for ${member.name}`}>
								<EllipsisIcon class="lucide" />
							</MenuTrigger>
							<MenuContent class={popup}>
								<MenuItem value="role" class={item}>{member.role === 'admin' ? 'Make member' : 'Make admin'}</MenuItem>
								<MenuItem value="remove" class={cn(item, 'text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive')}>Remove</MenuItem>
							</MenuContent>
						</Menu>
					</li>
				{/each}
			</ul>
		</TabsPanel>

		<TabsPanel value="notifications" class="pt-4 text-sm outline-none">
			<Accordion>
				{#each channels as channel (channel.value)}
					<AccordionItem value={channel.value} class="not-last:border-b">
						<AccordionHeader class="flex">
							<AccordionTrigger
								class="group/trigger focus-visible:ring-ring/50 relative flex flex-1 items-start justify-between rounded-md border border-transparent py-4 text-left text-sm font-medium outline-none hover:underline focus-visible:ring-3"
							>
								{channel.label}
								<ChevronDownIcon class="lucide text-muted-foreground size-4 shrink-0 group-data-open/trigger:rotate-180" />
							</AccordionTrigger>
						</AccordionHeader>
						<AccordionPanel class="flex flex-col gap-3 pb-4 text-sm">
							{#each channel.notifications as notification (notification.value)}
								<label class={cn(label, 'font-normal')}>
									<Switch
										bind:checked={settings[channel.value][notification.value]}
										class="data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 focus-visible:ring-ring/50 relative inline-flex h-[18.4px] w-[32px] shrink-0 items-center rounded-full border border-transparent shadow-xs outline-none focus-visible:ring-3"
									>
										<SwitchThumb
											class="bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground pointer-events-none block size-4 rounded-full data-checked:translate-x-[calc(100%_-_2px)]"
										/>
									</Switch>
									{notification.label}
								</label>
							{/each}
						</AccordionPanel>
					</AccordionItem>
				{/each}
			</Accordion>
		</TabsPanel>
	</Tabs>

	<AlertDialog bind:open={isConfirming}>
		<AlertDialogBackdrop class="fixed inset-0 bg-black/10 supports-backdrop-filter:backdrop-blur-xs" />
		<AlertDialogContent
			class="bg-popover text-popover-foreground ring-foreground/10 fixed top-1/2 left-1/2 m-0 grid w-full max-w-xs -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl border-0 p-6 ring-1 outline-none sm:max-w-lg"
		>
			<div class="grid gap-1.5 text-left">
				<AlertDialogTitle class="text-lg font-medium">Remove {removing?.name}?</AlertDialogTitle>
				<AlertDialogDescription class="text-muted-foreground text-sm">They lose access to this project right away.</AlertDialogDescription>
			</div>
			<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<AlertDialogClose class={buttonVariants({ variant: 'outline' })}>Cancel</AlertDialogClose>
				<AlertDialogClose class={buttonVariants({ variant: 'destructive' })} onclick={remove}>Remove</AlertDialogClose>
			</div>
		</AlertDialogContent>
	</AlertDialog>

	<Button class={cn(buttonVariants(), 'self-start')} onclick={() => save(settings)}>Save settings</Button>
</main>
