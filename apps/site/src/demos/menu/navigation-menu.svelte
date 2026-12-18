<script lang="ts">
	import {
		NavigationMenuContent,
		NavigationMenuItem,
		NavigationMenuLink,
		NavigationMenuList,
		NavigationMenuRoot,
		NavigationMenuTrigger,
	} from "@hmziqrs/brand-svelte/ui/navigation-menu";
</script>

<NavigationMenuRoot>
	<NavigationMenuList>
		<NavigationMenuItem>
			<NavigationMenuTrigger>Start</NavigationMenuTrigger>
			<NavigationMenuContent>
				<div class="grid w-80 gap-1">
					<NavigationMenuLink href="/docs/">Introduction</NavigationMenuLink>
					<NavigationMenuLink href="/docs/components/menu/">Menu</NavigationMenuLink>
				</div>
			</NavigationMenuContent>
		</NavigationMenuItem>
		<NavigationMenuItem>
			<NavigationMenuTrigger>Components</NavigationMenuTrigger>
			<NavigationMenuContent>
				<div class="grid w-80 gap-1">
					<NavigationMenuLink href="/docs/components/rail/">Rail</NavigationMenuLink>
					<NavigationMenuLink href="/docs/components/tag/">Tag</NavigationMenuLink>
				</div>
			</NavigationMenuContent>
		</NavigationMenuItem>
	</NavigationMenuList>
</NavigationMenuRoot>
