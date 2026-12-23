<script lang="ts">
	import {
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarGroupContent,
		SidebarGroupLabel,
		SidebarHeader,
		SidebarMenu,
		SidebarMenuButton,
		SidebarMenuItem,
		SidebarProvider,
		SidebarTrigger,
	} from "@hmziqrs/brand-svelte/ui/sidebar";
	import House from "@lucide/svelte/icons/house";
	import Download from "@lucide/svelte/icons/download";
	import Library from "@lucide/svelte/icons/library";
	import Palette from "@lucide/svelte/icons/palette";
</script>

<div class="relative h-80 overflow-hidden rounded-card border contain-paint">
	<SidebarProvider>
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<p class="px-2 text-sm font-medium group-data-[collapsible=icon]:hidden">Docs</p>
			</SidebarHeader>
			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel>Start</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton isActive>
									{#snippet child({ props })}
										<a href="/docs/" {...props}>
											<House />
											<span>Introduction</span>
										</a>
									{/snippet}
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton>
									{#snippet child({ props })}
										<a href="/docs/install/" {...props}>
											<Download />
											<span>Install</span>
										</a>
									{/snippet}
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
				<SidebarGroup>
					<SidebarGroupLabel>Reference</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton>
									{#snippet child({ props })}
										<a href="/docs/components/button/" {...props}>
											<Library />
											<span>Components</span>
										</a>
									{/snippet}
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton>
									{#snippet child({ props })}
										<a href="/docs/foundations/color/" {...props}>
											<Palette />
											<span>Tokens</span>
										</a>
									{/snippet}
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>
		</Sidebar>
		<div class="flex min-w-0 flex-1 flex-col gap-3 p-4">
			<SidebarTrigger />
			<p class="text-sm text-muted-foreground">Main content</p>
		</div>
	</SidebarProvider>
</div>
