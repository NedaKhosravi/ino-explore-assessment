import type { Creator } from "../types";

export function createCreators(): readonly Creator[] {
  return ["Maya Chen", "Noah Williams", "Leila Hassan", "Sofia Rivera",
    "Ethan Park", "Amara Okafor", "Oliver Reed", "Isla Patel"].map((displayName, i) => ({
    id: `creator-${String(i + 1).padStart(3, "0")}`,
    displayName,
    avatar: `https://i.pravatar.cc/160?img=${i + 11}`,
  }));
}
