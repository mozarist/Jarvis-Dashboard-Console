/**
 * Owner display profile. Personal values come from env (HARVEY_USER_*) so they
 * never land in the committed template; defaults stay generic. This module is
 * icon-free on purpose — Server Components import it (name + initials only);
 * nav structure with icons stays in `lib/navigation.ts`.
 */
const userName = process.env.HARVEY_USER_NAME?.trim() || "Your Name"

export type UserProfile = {
  name: string
  role: string
  initials: string
}

export const userProfile: UserProfile = {
  name: userName,
  role: process.env.HARVEY_USER_ROLE?.trim() || "Workspace owner",
  initials: userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join(""),
}
