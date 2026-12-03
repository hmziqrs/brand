
import type { LineArtKind } from "@hmziq/brand-core/motion/line-art";
import type { Channel } from "#brand/blocks/content/types.ts";
import type { PricingFaqData } from "./pricing-types";

export type CompanyIcon = (props: Record<string, unknown>) => unknown;

export type PersonLink = { label: string; href: string; icon: { path: string } };

/** A book's cover colors: oxide, near-black or paper. */
export type BookTone = "oxide" | "ink" | "paper";

export type BookStep = {
	n: string;
	label: string;
	title: string;
	body: string;
	meta: [string, string];
	doc: { title: string; art: LineArtKind; tone: BookTone };
};

export type BookStepsData = {
	kicker: string;
	title: string;
	accent?: string;
	eyebrow: string;
	seed: string;
	back: { title: string; body: string };
	steps: BookStep[];
};

export type Commitment = { n: string; title: string; body: string; icon: CompanyIcon };

export type CommitmentsData = {
	kicker: string;
	title: string;
	seed: string;
	items: Commitment[];
};

export type ExperienceRole = { org: string; role: string; dates: string; year: string; line: string; now?: boolean };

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

export type StackDiscipline = { n: string; name: string; title: string; dek: string; art: LineArtKind; tools: string[] };

export type AboutEssayData = {
	title: string;
	/** The part of the title in oxide; it must end the title. */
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
