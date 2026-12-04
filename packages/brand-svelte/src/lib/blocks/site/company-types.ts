export type { BookStep, BookStepsData, BookTone, ExperienceRole, StackDiscipline } from "@hmziq/brand-core/data";
import type { BookStepsData, ExperienceRole, StackDiscipline } from "@hmziq/brand-core/data";
import type { Component } from "svelte";
import type { PersonLink } from "$brand/components/person-card.svelte";
import type { Channel } from "$brand/blocks/content/types.js";
import type { PricingFaqData } from "./pricing-types.js";

export type CompanyIcon = Component<{ class?: string }>;

export type Commitment = { n: string; title: string; body: string; icon: CompanyIcon };

export type CommitmentsData = {
	kicker: string;
	title: string;
	seed: string;
	items: Commitment[];
};

export type ContactPerson = { name: string; role: string; years: string; cv: string; status: string; links?: PersonLink[] };

export type ContactDirectData = {
	title: string;
	lede: string;
	pick: string;
	replies: string;
	person: ContactPerson;
	channels: Channel[];
	how: BookStepsData;
	facts: { kicker: string; seed: string; items: { value: string; label: string; oxide?: boolean }[] };
	faq: PricingFaqData & { kicker: string };
};

export type AboutEssayData = {
	title: string;
	/** Must end `title`. */
	accent: string;
	lede: string;
	believe: {
		kicker: string;
		title: string;
		lead: { before: string; hit: string; after: string };
		paragraphs: string[];
	};
	commitments: CommitmentsData;
	stack: { kicker: string; title: string; aside: string; foot: string; items: StackDiscipline[] };
	who: {
		kicker: string;
		title: string;
		body: string;
		bio: string;
		links: { work: string; cv: string };
		rail: { kicker: string };
		roles: ExperienceRole[];
	};
	person: ContactPerson;
};
