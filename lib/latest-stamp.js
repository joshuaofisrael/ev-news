import { toIso } from "./dates.js";

export function latestPostStamp(posts) {
  let latest = "";
  for (const post of posts || []) {
    const stamp = toIso(post?.data?.updatedAt || post?.data?.date || post?.date);
    if (stamp && stamp > latest) latest = stamp;
  }
  return latest ? latest.slice(0, 10) : "";
}
