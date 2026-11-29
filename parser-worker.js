"use strict";

const USERNAME_PATTERN = /^[a-z0-9._]{1,30}$/i;

function categoryFromFilename(fileName) {
  const name = String(fileName || "").toLowerCase();
  if (/(?:^|[_-])following(?:[_-]?\d+)?\.json$/.test(name)) return "following";
  if (/(?:^|[_-])followers?(?:[_-]?\d+)?\.json$/.test(name)) return "followers";
  return null;
}

function normalizeUsername(value) {
  if (typeof value !== "string") return null;
  const username = value.trim().replace(/^@/, "");
  return USERNAME_PATTERN.test(username) ? username.toLowerCase() : null;
}

function candidatesFromEntry(entry) {
  if (typeof entry === "string") return [entry];
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];

  const candidates = [];
  if (Array.isArray(entry.string_list_data)) {
    for (const relationship of entry.string_list_data) {
      if (relationship && typeof relationship === "object") candidates.push(relationship.value);
    }
  }
  candidates.push(entry.username, entry.title);
  return candidates.filter((value) => typeof value === "string");
}

function parseExport(fileName, text) {
  const filenameCategory = categoryFromFilename(fileName);
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { ok: false, category: filenameCategory, error: `Invalid JSON: ${error.message}` };
  }

  let entries;
  let dataCategory = null;
  if (Array.isArray(data)) {
    entries = data;
  } else if (data && typeof data === "object") {
    if (Array.isArray(data.relationships_following)) {
      entries = data.relationships_following;
      dataCategory = "following";
    } else if (Array.isArray(data.relationships_followers)) {
      entries = data.relationships_followers;
      dataCategory = "followers";
    } else if (Array.isArray(data.following)) {
      entries = data.following;
      dataCategory = "following";
    } else if (Array.isArray(data.followers)) {
      entries = data.followers;
      dataCategory = "followers";
    } else {
      return { ok: false, category: filenameCategory, error: "Unsupported JSON structure. Expected a followers list or relationships_following array." };
    }
  } else {
    return { ok: false, category: filenameCategory, error: "Unsupported JSON data. Expected an array or Instagram relationship object." };
  }

  const category = dataCategory || filenameCategory;
  if (!category) {
    return { ok: false, category: null, error: "Could not identify this file. Use its original followers_*.json or following.json filename." };
  }
  if (dataCategory && filenameCategory && dataCategory !== filenameCategory) {
    return { ok: false, category: filenameCategory, error: `The file name indicates ${filenameCategory}, but its JSON contains ${dataCategory} data.` };
  }

  if (entries.length > 0 && !entries.some((entry) => candidatesFromEntry(entry).length > 0)) {
    return { ok: false, category, error: "No usernames found. Check that this is an original Instagram followers or following export file." };
  }

  const usernames = new Map();
  let skipped = 0;
  for (const entry of entries) {
    const candidates = candidatesFromEntry(entry);
    let accepted = null;
    for (const candidate of candidates) {
      accepted = normalizeUsername(candidate);
      if (accepted) break;
    }
    if (accepted) usernames.set(accepted, accepted);
    else skipped += 1;
  }

  return { ok: true, category, usernames: [...usernames.values()], skipped, entries: entries.length };
}

self.onmessage = (event) => {
  const { id, fileName, text } = event.data || {};
  self.postMessage({ id, ...parseExport(fileName, text) });
};
