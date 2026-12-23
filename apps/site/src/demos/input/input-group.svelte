<script lang="ts">
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@hmziqrs/brand-svelte/ui/input-group";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-6">
	<div class="flex flex-col gap-2">
		<Label for="website-svelte">Website</Label>
		<InputGroup dir="ltr">
			<InputGroupAddon>
				<InputGroupText>https://</InputGroupText>
			</InputGroupAddon>
			<InputGroupInput id="website-svelte" placeholder="example.com" />
		</InputGroup>
	</div>
	<div class="flex flex-col gap-2">
		<Label for="price-svelte">Price</Label>
		<InputGroup>
			<InputGroupAddon>
				<InputGroupText>$</InputGroupText>
			</InputGroupAddon>
			<InputGroupInput id="price-svelte" placeholder="0.00" />
		</InputGroup>
	</div>
</div>
