<script lang="ts">
	import * as Accordion from '$brand/ui/accordion/index.js';
	import * as AlertDialog from '$brand/ui/alert-dialog/index.js';
	import { Button } from '$brand/ui/button/index.js';
	import * as DropdownMenu from '$brand/ui/dropdown-menu/index.js';
	import { Input } from '$brand/ui/input/index.js';
	import { Label } from '$brand/ui/label/index.js';
	import * as Select from '$brand/ui/select/index.js';
	import { Switch } from '$brand/ui/switch/index.js';
	import * as Tabs from '$brand/ui/tabs/index.js';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { channels, initialSettings, type Member, save, visibilities } from '../settings';

	const settings = $state(initialSettings());
	let removing = $state<Member | null>(null);
	let isConfirming = $state(false);
	const visibility = $derived(visibilities.find((item) => item.value === settings.visibility)?.label);

	function confirmRemoval(member: Member) {
		removing = member;
		isConfirming = true;
	}

	function toggleRole(member: Member) {
		member.role = member.role === 'admin' ? 'member' : 'admin';
	}

	function remove() {
		settings.members = settings.members.filter((member) => member.id !== removing?.id);
		isConfirming = false;
	}
</script>

<main class="mx-auto flex max-w-xl flex-col gap-6 p-6">
	<h1 class="text-2xl font-medium">Project settings</h1>
	<Tabs.Root value="general">
		<Tabs.List aria-label="Settings">
			<Tabs.Trigger value="general">General</Tabs.Trigger>
			<Tabs.Trigger value="members">Members</Tabs.Trigger>
			<Tabs.Trigger value="notifications">Notifications</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="general" class="flex flex-col gap-4 pt-4">
			<div class="flex flex-col gap-2">
				<Label for="project-name">Project name</Label>
				<Input id="project-name" bind:value={settings.name} />
			</div>
			<div class="flex flex-col gap-2">
				<Label for="visibility">Visibility</Label>
				<Select.Root type="single" bind:value={settings.visibility} items={visibilities}>
					<Select.Trigger id="visibility" class="w-48">{visibility}</Select.Trigger>
					<Select.Content>
						{#each visibilities as item (item.value)}
							<Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		</Tabs.Content>

		<Tabs.Content value="members" class="pt-4">
			<ul class="divide-y rounded-lg border">
				{#each settings.members as member (member.id)}
					<li class="flex items-center gap-3 px-3 py-2 text-sm">
						<span class="flex-1">{member.name}</span>
						<span class="text-muted-foreground">{member.role === 'admin' ? 'Admin' : 'Member'}</span>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button {...props} variant="ghost" size="icon-sm" aria-label={`Actions for ${member.name}`}>
										<EllipsisIcon class="lucide" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end">
								<DropdownMenu.Item onSelect={() => toggleRole(member)}>
									{member.role === 'admin' ? 'Make member' : 'Make admin'}
								</DropdownMenu.Item>
								<DropdownMenu.Item variant="destructive" onSelect={() => confirmRemoval(member)}>Remove</DropdownMenu.Item>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					</li>
				{/each}
			</ul>
		</Tabs.Content>

		<Tabs.Content value="notifications" class="pt-4">
			<Accordion.Root type="single">
				{#each channels as channel (channel.value)}
					<Accordion.Item value={channel.value}>
						<Accordion.Trigger>{channel.label}</Accordion.Trigger>
						<Accordion.Content class="flex flex-col gap-3">
							{#each channel.notifications as item (item.value)}
								<Label class="font-normal">
									<Switch bind:checked={settings[channel.value][item.value]} />
									{item.label}
								</Label>
							{/each}
						</Accordion.Content>
					</Accordion.Item>
				{/each}
			</Accordion.Root>
		</Tabs.Content>
	</Tabs.Root>

	<AlertDialog.Root bind:open={isConfirming}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Remove {removing?.name}?</AlertDialog.Title>
				<AlertDialog.Description>They lose access to this project right away.</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action variant="destructive" onclick={remove}>Remove</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>

	<Button class="self-start" onclick={() => save(settings)}>Save settings</Button>
</main>
