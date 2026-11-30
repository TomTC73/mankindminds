export const CATEGORY_MATCHES = {
  music: ["music", "musician", "singer", "songwriter", "composer", "producer"],
  writing: ["writing", "writer", "author", "poet", "novelist", "screenwriter", "copywriter"],
  videos: ["video", "content creator", "videographer", "filmmaker", "youtuber"],
  art: ["art", "artist", "illustrator", "photographer", "painter", "sculptor", "designer"],
  tattoos: ["tattoo"],
};

export function matchesCategory(value, category) {
  const name = (value || "").toLowerCase();
  if (category !== "tattoos" && name.includes("tattoo")) return false;
  return CATEGORY_MATCHES[category]?.some((match) => name.includes(match)) || false;
}
