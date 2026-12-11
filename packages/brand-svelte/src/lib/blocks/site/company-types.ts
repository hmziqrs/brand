export type {
  BookStep,
  BookStepsData,
  BookTone,
  ContactPerson,
  ExperienceRole,
  PersonLink,
  StackDiscipline,
} from "@hmziqrs/brand-core/data";
import type {
  AboutEssayData as CoreAboutEssayData,
  Commitment as CoreCommitment,
  CommitmentsData as CoreCommitmentsData,
  ContactDirectData as CoreContactDirectData,
} from "@hmziqrs/brand-core/data";
import type { Component } from "svelte";
import type { Channel } from "$brand/blocks/content/types.js";

export type CompanyIcon = Component<{ class?: string }>;

export type Commitment = CoreCommitment & { icon?: CompanyIcon };

export type CommitmentsData = Omit<CoreCommitmentsData, "items"> & { items: Commitment[] };

export type ContactDirectData = Omit<CoreContactDirectData, "channels"> & { channels: Channel[] };

export type AboutEssayData = Omit<CoreAboutEssayData, "commitments"> & { commitments: CommitmentsData };
