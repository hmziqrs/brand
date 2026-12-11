import { members as example, type Member, type MemberRole } from "@hmziqrs/brand-core/app/demo-data";

const key = "svelte-app roster v1";

let roster = $state<Member[]>([...example]);

let restored = false;
export function restore(): void {
  if (restored || typeof window === "undefined") return;
  restored = true;
  try {
    const held = window.sessionStorage.getItem(key);
    if (held) roster = JSON.parse(held) as Member[];
  } catch {}
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(roster));
  } catch {}
}

export function allMembers(): Member[] {
  return roster;
}

export function memberById(id: string): Member | undefined {
  return roster.find((member) => member.id === id);
}

export function nameOf(email: string): string {
  return email
    .split("@")[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

export function inviteMembers(emails: string[], role: MemberRole): Member[] {
  const joined = new Date().toISOString().slice(0, 10);
  const highestInvite = roster.reduce((max, member) => {
    const held = /^usr_invite_(\d+)$/.exec(member.id);
    return held ? Math.max(max, Number(held[1])) : max;
  }, roster.length);
  const added = emails.map((email, at) => ({
    id: `usr_invite_${highestInvite + at + 1}`,
    name: nameOf(email),
    email,
    role,
    status: "Invited" as const,
    lastActive: null,
    joined,
    twoStep: false,
    signInMethod: "Email" as const,
  }));
  roster = [...roster, ...added];
  persist();
  return added;
}

export function changeRoles(ids: string[], role: MemberRole): void {
  roster = roster.map((member) => (ids.includes(member.id) ? { ...member, role } : member));
  persist();
}

export function updateMember(id: string, patch: { name: string; role: MemberRole }): void {
  roster = roster.map((member) => (member.id === id ? { ...member, ...patch } : member));
  persist();
}

export function removeMembers(ids: string[]): void {
  roster = roster.filter((member) => !ids.includes(member.id));
  persist();
}
