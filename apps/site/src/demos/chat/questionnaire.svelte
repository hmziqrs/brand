<script lang="ts">
	import {
		Questionnaire,
		QuestionnaireActions,
		QuestionnaireChoice,
		QuestionnaireChoiceDescription,
		QuestionnaireChoices,
		QuestionnaireDescription,
		QuestionnaireError,
		QuestionnaireItem,
		QuestionnaireNext,
		QuestionnairePrevious,
		QuestionnaireProgress,
		QuestionnaireSubmit,
		QuestionnaireTitle,
	} from "@hmziqrs/brand-svelte/ui/questionnaire";

	const items = [
		{ name: "approach", required: true, choices: [{ value: "smallest" }, { value: "incremental" }, { value: "replace" }] },
		{ name: "timing", required: true, choices: [{ value: "now" }, { value: "cycle" }, { value: "backlog" }] },
	];

	let saved = $state("");

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		saved = "Plan saved.";
	}
</script>

<div class="flex w-full max-w-lg min-w-0 flex-col gap-4">
	<Questionnaire {items} onsubmit={handleSubmit}>
		<QuestionnaireProgress />
		<QuestionnaireItem name="approach" required>
			<QuestionnaireTitle>How should we approach this change?</QuestionnaireTitle>
			<QuestionnaireDescription>Choose a strategy for the change.</QuestionnaireDescription>
			<QuestionnaireChoices>
				<QuestionnaireChoice value="smallest">
					<span class="font-medium">Make the smallest safe change</span>
					<QuestionnaireChoiceDescription>Keep the work focused on the requested behavior.</QuestionnaireChoiceDescription>
				</QuestionnaireChoice>
				<QuestionnaireChoice value="incremental">Refactor one module at a time</QuestionnaireChoice>
				<QuestionnaireChoice value="replace">Replace the implementation completely</QuestionnaireChoice>
			</QuestionnaireChoices>
			<QuestionnaireError />
		</QuestionnaireItem>
		<QuestionnaireItem name="timing" required>
			<QuestionnaireTitle>When should work begin?</QuestionnaireTitle>
			<QuestionnaireDescription>Choose when the work should start.</QuestionnaireDescription>
			<QuestionnaireChoices>
				<QuestionnaireChoice value="now">Start now</QuestionnaireChoice>
				<QuestionnaireChoice value="cycle">Next development cycle</QuestionnaireChoice>
				<QuestionnaireChoice value="backlog">Add it to the backlog</QuestionnaireChoice>
			</QuestionnaireChoices>
			<QuestionnaireError />
		</QuestionnaireItem>
		<QuestionnaireActions>
			<QuestionnairePrevious />
			<QuestionnaireNext />
			<QuestionnaireSubmit>Save plan</QuestionnaireSubmit>
		</QuestionnaireActions>
	</Questionnaire>
	{#if saved}
		<p class="text-sm text-muted-foreground">{saved}</p>
	{/if}
</div>
