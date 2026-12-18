<script lang="ts">
	import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@hmziqrs/brand-svelte/ui/accordion";
</script>

<Accordion type="single" class="w-full max-w-md">
	<AccordionItem value="item-1">
		<AccordionTrigger>What does single mode do?</AccordionTrigger>
		<AccordionContent>Opening an item closes the one that was open.</AccordionContent>
	</AccordionItem>
	<AccordionItem value="item-2">
		<AccordionTrigger>What does multiple mode do?</AccordionTrigger>
		<AccordionContent>Each item opens and closes on its own.</AccordionContent>
	</AccordionItem>
	<AccordionItem value="item-3">
		<AccordionTrigger>What does each trigger show?</AccordionTrigger>
		<AccordionContent>The question text and a chevron that flips when the item opens.</AccordionContent>
	</AccordionItem>
</Accordion>
