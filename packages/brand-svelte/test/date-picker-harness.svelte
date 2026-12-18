<script lang="ts">
	import { CalendarDate, CalendarDateTime, getLocalTimeZone, type DateValue } from '@internationalized/date'
	import CalendarIcon from '@lucide/svelte/icons/calendar'
	import ChevronDown from '@lucide/svelte/icons/chevron-down'
	import { Button } from '$brand/ui/button/index.js'
	import { Calendar as CalendarRoot } from '$brand/ui/calendar/index.js'
	import { Input } from '$brand/ui/input/index.js'
	import { Label } from '$brand/ui/label/index.js'
	import { Popover, PopoverContent, PopoverTrigger } from '$brand/ui/popover/index.js'

	let { variant }: { variant: 'popover' | 'input' | 'datetime' } = $props()

	let popoverOpen = $state(false)
	let popoverDate = $state<DateValue | undefined>(undefined)

	let inputOpen = $state(false)
	let inputDate = $state<DateValue | undefined>(new CalendarDate(2025, 6, 1))
	let inputMonth = $state<DateValue>(new CalendarDate(2025, 6, 1))
	let inputValue = $state(formatDate(new CalendarDate(2025, 6, 1)))

	let dateTimeOpen = $state(false)
	let dateTimeDate = $state<DateValue | undefined>(undefined)

	function formatDate(date: DateValue | undefined) {
		return date
			? date
					.toDate(getLocalTimeZone())
					.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' })
			: ''
	}

	function isValidDate(date: Date) {
		return !Number.isNaN(date.getTime())
	}

	function calendarDateFrom(date: Date) {
		return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
	}

	function onDateInput(event: Event) {
		const date = new Date((event.currentTarget as HTMLInputElement).value)
		if (isValidDate(date)) {
			inputDate = calendarDateFrom(date)
			inputMonth = inputDate
		}
	}

	function onTimeInput(event: Event) {
		if (!dateTimeDate) return
		const [hours, minutes, seconds] = (event.currentTarget as HTMLInputElement).value
			.split(':')
			.map(Number)
		dateTimeDate = new CalendarDateTime(
			dateTimeDate.year,
			dateTimeDate.month,
			dateTimeDate.day,
			hours,
			minutes,
			seconds
		)
	}
</script>

{#if variant === 'popover'}
	<div class="flex flex-col gap-3">
		<Label for="date" class="px-1">Date of birth</Label>
		<Popover bind:open={popoverOpen}>
			<PopoverTrigger>
				{#snippet child({ props })}
					<Button {...props} id="date" variant="outline" class="w-48 justify-between font-normal">
						{popoverDate ? popoverDate.toDate(getLocalTimeZone()).toLocaleDateString() : 'Select date'}
						<ChevronDown class="lucide" aria-hidden="true" />
					</Button>
				{/snippet}
			</PopoverTrigger>
			<PopoverContent class="w-auto overflow-hidden p-0" align="start">
				<CalendarRoot
					type="single"
					captionLayout="dropdown"
					value={popoverDate}
					onValueChange={(date: DateValue | undefined) => {
						popoverDate = date
						popoverOpen = false
					}}
				/>
			</PopoverContent>
		</Popover>
	</div>
{:else if variant === 'input'}
	<div class="flex flex-col gap-3">
		<Label for="date" class="px-1">Subscription Date</Label>
		<div class="relative flex gap-2">
			<Input
				id="date"
				bind:value={inputValue}
				placeholder="June 01, 2025"
				class="bg-background pe-12"
				oninput={onDateInput}
				onkeydown={(event) => {
					if (event.key === 'ArrowDown') {
						event.preventDefault()
						inputOpen = true
					}
				}}
			/>
			<Popover bind:open={inputOpen}>
				<PopoverTrigger>
					{#snippet child({ props })}
						<Button
							{...props}
							id="date-picker"
							variant="ghost"
							class="absolute top-1/2 end-2 size-6 -translate-y-1/2"
						>
							<CalendarIcon class="lucide size-4" aria-hidden="true" />
							<span class="sr-only">Select date</span>
						</Button>
					{/snippet}
				</PopoverTrigger>
				<PopoverContent class="w-auto overflow-hidden p-0" align="end" alignOffset={-8} sideOffset={10}>
					<CalendarRoot
						type="single"
						captionLayout="dropdown"
						value={inputDate}
						bind:placeholder={inputMonth}
						onValueChange={(date: DateValue | undefined) => {
							inputDate = date
							inputValue = formatDate(date)
							inputOpen = false
						}}
					/>
				</PopoverContent>
			</Popover>
		</div>
	</div>
{:else}
	<div class="flex gap-4">
		<div class="flex flex-col gap-3">
			<Label for="date-picker" class="px-1">Date</Label>
			<Popover bind:open={dateTimeOpen}>
				<PopoverTrigger>
					{#snippet child({ props })}
						<Button {...props} id="date-picker" variant="outline" class="w-32 justify-between font-normal">
							{dateTimeDate ? dateTimeDate.toDate(getLocalTimeZone()).toLocaleDateString() : 'Select date'}
							<ChevronDown class="lucide" aria-hidden="true" />
						</Button>
					{/snippet}
				</PopoverTrigger>
				<PopoverContent class="w-auto overflow-hidden p-0" align="start">
					<CalendarRoot
						type="single"
						captionLayout="dropdown"
						value={dateTimeDate}
						onValueChange={(date: DateValue | undefined) => {
							dateTimeDate = date
							dateTimeOpen = false
						}}
					/>
				</PopoverContent>
			</Popover>
		</div>
		<div class="flex flex-col gap-3">
			<Label for="time-picker" class="px-1">Time</Label>
			<Input
				type="time"
				id="time-picker"
				step="1"
				disabled={!dateTimeDate}
				value="10:30:00"
				class="appearance-none bg-background [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
				oninput={onTimeInput}
			/>
		</div>
	</div>
{/if}
