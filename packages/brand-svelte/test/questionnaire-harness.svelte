<script lang="ts">
	import {
		Questionnaire,
		QuestionnaireActions,
		QuestionnaireChoice,
		QuestionnaireChoiceDescription,
		QuestionnaireChoices,
		QuestionnaireDescription,
		QuestionnaireError,
		QuestionnaireInput,
		QuestionnaireItem,
		QuestionnaireNext,
		QuestionnairePrevious,
		QuestionnaireProgress,
		QuestionnaireSkip,
		QuestionnaireSubmit,
		QuestionnaireTitle,
	} from "$brand/ui/questionnaire/index.js";

	const items = [
		{ name: "approach", required: true, choices: [{ value: "smallest" }, { value: "incremental" }, { value: "replace" }] },
		{ name: "checks", choices: [{ value: "tests" }, { value: "types" }, { value: "visual" }] },
		{ name: "timing", required: true, choices: [{ value: "now" }, { value: "cycle" }, { value: "backlog" }] },
	] as const;

	type QuestionnaireAnswers = {
		approach: FormDataEntryValue | null;
		checks: FormDataEntryValue[];
		timing: FormDataEntryValue | null;
	};

	let submittedAnswers = $state<QuestionnaireAnswers[]>([]);

	function handleAnswersSubmit(event: SubmitEvent) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget as HTMLFormElement);
		submittedAnswers = [
			...submittedAnswers,
			{
				approach: formData.get("approach"),
				checks: formData.getAll("checks"),
				timing: formData.get("timing"),
			},
		];
	}
</script>

<div class="w-full min-w-sm max-w-lg">
	<Questionnaire class="w-full max-w-lg" {items} shortcuts="letters" onsubmit={handleAnswersSubmit}>
		<QuestionnaireProgress />
		<QuestionnaireItem name="approach" required>
			<QuestionnaireTitle>How should we approach this change?</QuestionnaireTitle>
			<QuestionnaireDescription>Choose a strategy or describe a more specific approach.</QuestionnaireDescription>
			<QuestionnaireChoices>
				<QuestionnaireChoice value="smallest">
					<span class="font-medium">Make the smallest safe change</span>
					<QuestionnaireChoiceDescription>
						Keep the implementation focused on the requested behavior.
					</QuestionnaireChoiceDescription>
				</QuestionnaireChoice>
				<QuestionnaireChoice value="incremental">Refactor one module at a time</QuestionnaireChoice>
				<QuestionnaireChoice value="replace">Replace the implementation completely</QuestionnaireChoice>
				<QuestionnaireInput aria-label="Another approach" placeholder="Describe another approach…" />
			</QuestionnaireChoices>
			<QuestionnaireError />
		</QuestionnaireItem>
		<QuestionnaireItem name="checks" multiple>
			<QuestionnaireTitle>What should be checked before handoff?</QuestionnaireTitle>
			<QuestionnaireDescription>Select every relevant check, or skip this optional question.</QuestionnaireDescription>
			<QuestionnaireChoices>
				<QuestionnaireChoice value="tests">Tests</QuestionnaireChoice>
				<QuestionnaireChoice value="types">Type checking</QuestionnaireChoice>
				<QuestionnaireChoice value="visual">Visual review</QuestionnaireChoice>
			</QuestionnaireChoices>
			<QuestionnaireError />
		</QuestionnaireItem>
		<QuestionnaireItem name="timing" required>
			<QuestionnaireTitle>When should work begin?</QuestionnaireTitle>
			<QuestionnaireDescription>Choose when the implementation should start.</QuestionnaireDescription>
			<QuestionnaireChoices>
				<QuestionnaireChoice value="now">Start now</QuestionnaireChoice>
				<QuestionnaireChoice value="cycle">Next development cycle</QuestionnaireChoice>
				<QuestionnaireChoice value="backlog">Add it to the backlog</QuestionnaireChoice>
			</QuestionnaireChoices>
			<QuestionnaireError />
		</QuestionnaireItem>
		<QuestionnaireActions>
			<QuestionnairePrevious />
			<QuestionnaireSkip />
			<QuestionnaireNext />
			<QuestionnaireSubmit>Save plan</QuestionnaireSubmit>
		</QuestionnaireActions>
	</Questionnaire>
	<p id="story-answers" class="min-h-[1lh] w-full text-xs text-muted-foreground">
		{submittedAnswers.length
			? JSON.stringify(submittedAnswers[submittedAnswers.length - 1])
			: "No answers submitted yet."}
	</p>
</div>
