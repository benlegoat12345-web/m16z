export function badgesFor({ userId, plan, profile, linkCount, views }) {
  const b = [];
  if (userId <= 100) b.push({ id: "early", label: "Early", desc: "One of the first 100 members" });
  if (plan === "premium") b.push({ id: "premium", label: "Premium", desc: "Premium member" });
  if (profile.avatar_url && profile.bio && linkCount >= 3) b.push({ id: "complete", label: "Complete", desc: "Avatar, bio and at least 3 links" });
  if (profile.music_url) b.push({ id: "sound", label: "Soundtrack", desc: "Has music on the page" });
  if (Number(views) >= 1000) b.push({ id: "popular", label: "Popular", desc: "1,000 views or more" });
  return b;
}
