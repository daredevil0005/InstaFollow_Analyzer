"use strict";

const STORAGE_KEY = "instaFollowAnalyzer.v1";
const PAGE_SIZE = 150;
const CATEGORY_NAMES = {
  notFollowingBack: "Don't follow back",
  mutual: "Mutual followers",
  fans: "Fans"
};
const USERNAME_PATTERN = /^[a-z0-9._]{1,30}$/i;

const elements = {
  search: document.getElementById("search"),
  resultsList: document.getElementById("results-list"),
  resultsSummary: document.getElementById("results-summary"),
  loadMore: document.getElementById("load-more"),
  importStatus: document.getElementById("import-status"),
  fileInput: document.getElementById("file-input"),
  chooseFiles: document.getElementById("choose-files"),
  exportCsv: document.getElementById("export-csv"),
  clearData: document.getElementById("clear-data"),
  lastAnalysis: document.getElementById("last-analysis"),
  excludeForm: document.getElementById("exclude-form"),
  excludeInput: document.getElementById("exclude-input"),
  excludeError: document.getElementById("exclude-error"),
  excludeList: document.getElementById("exclude-list"),
  excludeEmpty: document.getElementById("exclude-empty"),
  excludeCount: document.getElementById("exclude-count"),
  dropzone: document.getElementById("dropzone")
};

let state = {
  followers: [],
  following: [],
  loaded: { followers: false, following: false },
  excluded: [],
  lastAnalyzedAt: null
};
let activeCategory = "notFollowingBack";
let analysis = null;
let filteredNames = [];
let renderedCount = 0;
let parserWorker = null;
let parserRequestId = 0;
const pendingParserRequests = new Map();
let searchTimer = null;

function normalizeNameList(value) {
  if (!Array.isArray(value)) return [];
  const names = new Map();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const username = item.trim().replace(/^@/, "");
    if (USERNAME_PATTERN.test(username)) names.set(username.toLowerCase(), username.toLowerCase());
  }
  return [...names.values()];
}

async function loadState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const saved = stored[STORAGE_KEY];
  if (!saved || typeof saved !== "object") return;
  state = {
    followers: normalizeNameList(saved.followers),
    following: normalizeNameList(saved.following),
    loaded: {
      followers: saved.loaded?.followers === true,
      following: saved.loaded?.following === true
    },
    excluded: normalizeNameList(saved.excluded),
    lastAnalyzedAt: typeof saved.lastAnalyzedAt === "string" ? saved.lastAnalyzedAt : null
  };
}

async function saveState() {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

function analysisReady() {
  return state.loaded.followers && state.loaded.following;
}

function updateAnalysis() {
  analysis = analysisReady()
    ? InstaFollowCore.analyze(state.followers, state.following, state.excluded)
    : null;
}

function formattedDate(isoDate) {
  if (!isoDate) return "Not analyzed yet";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Not analyzed yet";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function setStatus(message, kind = "info") {
  elements.importStatus.textContent = message;
  elements.importStatus.className = `status-message ${kind}`;
}

function appendUsernameRow(username) {
  const row = document.createElement("div");
  row.className = "account-row";
  const identity = document.createElement("div");
  identity.className = "account-identity";
  const avatar = document.createElement("span");
  avatar.className = "avatar-placeholder";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = username.slice(0, 1).toUpperCase();
  const name = document.createElement("span");
  name.className = "username";
  name.textContent = username;
  identity.append(avatar, name);
  const profile = document.createElement("a");
  profile.className = "profile-link";
  profile.href = `https://www.instagram.com/${encodeURIComponent(username)}/`;
  profile.target = "_blank";
  profile.rel = "noopener noreferrer";
  profile.setAttribute("aria-label", `Open ${username}'s Instagram profile in a new tab`);
  profile.textContent = "View profile ↗";
  row.append(identity, profile);
  elements.resultsList.append(row);
}

function renderMore() {
  const nextEnd = Math.min(renderedCount + PAGE_SIZE, filteredNames.length);
  for (let index = renderedCount; index < nextEnd; index += 1) appendUsernameRow(filteredNames[index]);
  renderedCount = nextEnd;
  elements.loadMore.hidden = renderedCount >= filteredNames.length;
  updateSummary();
}

function updateSummary() {
  if (!analysis) {
    elements.resultsSummary.textContent = "Import both followers and following files to compare your accounts.";
  } else if (filteredNames.length === 0) {
    const hasQuery = Boolean(elements.search.value.trim());
    elements.resultsSummary.textContent = hasQuery ? "No usernames match your search." : "No accounts in this category after exclusions.";
  } else {
    elements.resultsSummary.textContent = `Showing ${renderedCount.toLocaleString()} of ${filteredNames.length.toLocaleString()} accounts`;
  }
}

function renderResults() {
  updateAnalysis();
  const hasData = Boolean(analysis);
  document.getElementById("results-title").textContent = CATEGORY_NAMES[activeCategory];
  elements.lastAnalysis.textContent = formattedDate(state.lastAnalyzedAt);
  elements.exportCsv.disabled = !hasData;
  elements.search.disabled = !hasData;
  elements.resultsList.replaceChildren();
  renderedCount = 0;

  for (const category of Object.keys(CATEGORY_NAMES)) {
    const count = hasData ? analysis.visible[category].length.toLocaleString() : "—";
    document.getElementById(`stat-${category}`).textContent = count;
    document.getElementById(`nav-count-${category}`).textContent = count;
    document.getElementById(`tab-count-${category}`).textContent = count;
  }

  for (const button of document.querySelectorAll("[data-category]")) {
    const selected = button.dataset.category === activeCategory;
    if (button.classList.contains("nav-item")) button.classList.toggle("active", selected);
    if (button.classList.contains("category-tab")) {
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    }
  }

  if (!hasData) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = '<span class="empty-icon" aria-hidden="true">⌁</span><strong>Your comparison will appear here</strong><span>Import both followers and following JSON files to see who follows back.</span>';
    elements.resultsList.append(empty);
    filteredNames = [];
    elements.loadMore.hidden = true;
    updateSummary();
    return;
  }

  filteredNames = InstaFollowCore.search(analysis.visible[activeCategory], elements.search.value);
  if (filteredNames.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact-empty";
    empty.innerHTML = elements.search.value.trim()
      ? '<strong>No matches found</strong><span>Try another username or clear your search.</span>'
      : '<strong>Nothing to show in this category</strong><span>All accounts here follow each other or are currently excluded.</span>';
    elements.resultsList.append(empty);
    elements.loadMore.hidden = true;
    updateSummary();
    return;
  }
  renderMore();
}

function renderExclusions() {
  elements.excludeList.replaceChildren();
  elements.excludeCount.textContent = String(state.excluded.length);
  elements.excludeEmpty.hidden = state.excluded.length > 0;
  for (const username of state.excluded) {
    const item = document.createElement("li");
    item.className = "exclude-chip";
    const name = document.createElement("span");
    name.textContent = username;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-exclusion";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${username} from exclusions`);
    remove.addEventListener("click", async () => {
      state.excluded = state.excluded.filter((entry) => InstaFollowCore.keyOf(entry) !== InstaFollowCore.keyOf(username));
      await saveState();
      renderExclusions();
      renderResults();
    });
    item.append(name, remove);
    elements.excludeList.append(item);
  }
}

function ensureParserWorker() {
  if (parserWorker) return parserWorker;
  parserWorker = new Worker(chrome.runtime.getURL("parser-worker.js"));
  parserWorker.addEventListener("message", (event) => {
    const result = event.data;
    const pending = pendingParserRequests.get(result.id);
    if (!pending) return;
    pendingParserRequests.delete(result.id);
    pending.resolve(result);
  });
  parserWorker.addEventListener("error", (event) => {
    for (const pending of pendingParserRequests.values()) pending.reject(new Error(event.message || "The JSON parser stopped unexpectedly."));
    pendingParserRequests.clear();
    parserWorker = null;
  });
  return parserWorker;
}

async function parseFile(file) {
  const text = await file.text();
  const id = ++parserRequestId;
  return new Promise((resolve, reject) => {
    pendingParserRequests.set(id, { resolve, reject });
    try {
      ensureParserWorker().postMessage({ id, fileName: file.name, text });
    } catch (error) {
      pendingParserRequests.delete(id);
      reject(error);
    }
  });
}

async function importFiles(fileList) {
  const files = [...fileList];
  if (files.length === 0) return;
  elements.chooseFiles.disabled = true;
  setStatus(`Reading ${files.length} file${files.length === 1 ? "" : "s"}…`, "info");
  const parsed = [];
  try {
    for (const file of files) {
      if (!file.name.toLowerCase().endsWith(".json")) {
        parsed.push({ ok: false, category: null, fileName: file.name, error: "Choose a JSON file from the extracted Instagram download." });
        continue;
      }
      try {
        parsed.push({ ...(await parseFile(file)), fileName: file.name });
      } catch (error) {
        parsed.push({ ok: false, category: null, fileName: file.name, error: error.message });
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    const successes = parsed.filter((result) => result.ok);
    const failures = parsed.filter((result) => !result.ok);
    const blockedCategories = new Set(failures.map((result) => result.category).filter(Boolean));
    const replacements = { followers: new Map(), following: new Map() };
    const seenCategory = new Set();
    for (const result of successes) {
      seenCategory.add(result.category);
      for (const username of result.usernames) replacements[result.category].set(username.toLowerCase(), username.toLowerCase());
    }

    let updated = false;
    for (const category of ["followers", "following"]) {
      if (seenCategory.has(category) && !blockedCategories.has(category)) {
        state[category] = [...replacements[category].values()];
        state.loaded[category] = true;
        updated = true;
      }
    }
    if (updated) {
      state.lastAnalyzedAt = analysisReady() ? new Date().toISOString() : state.lastAnalyzedAt;
      await saveState();
    }

    renderResults();
    const messages = [];
    for (const category of ["followers", "following"]) {
      if (blockedCategories.has(category)) messages.push(`${category} not changed because at least one selected file was invalid`);
      else if (seenCategory.has(category)) messages.push(`${replacements[category].size.toLocaleString()} ${category} usernames imported`);
    }
    for (const failure of failures) messages.push(`${failure.fileName}: ${failure.error}`);
    const skipped = successes.reduce((sum, result) => sum + result.skipped, 0);
    if (skipped) messages.push(`${skipped} row${skipped === 1 ? "" : "s"} without a valid username skipped`);
    if (!successes.length) setStatus(messages.join(". ") || "No valid files were imported.", "error");
    else if (failures.length || skipped) setStatus(messages.join(". "), "warning");
    else setStatus(`${messages.join(" · ")}.`, "success");
  } catch (error) {
    setStatus(`Import failed: ${error.message}`, "error");
  } finally {
    elements.chooseFiles.disabled = false;
    elements.fileInput.value = "";
  }
}

function exportCsv() {
  if (!analysis) return;
  const csv = InstaFollowCore.toCsv(analysis);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `instafollow-analysis-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function cleanInputUsername(value) {
  const username = String(value || "").trim().replace(/^@/, "");
  return USERNAME_PATTERN.test(username) ? username.toLowerCase() : null;
}

async function addExclusion(event) {
  event.preventDefault();
  elements.excludeError.textContent = "";
  const username = cleanInputUsername(elements.excludeInput.value);
  if (!username) {
    elements.excludeError.textContent = "Enter a valid Instagram username (letters, numbers, periods, or underscores).";
    return;
  }
  if (state.excluded.some((entry) => InstaFollowCore.keyOf(entry) === username)) {
    elements.excludeError.textContent = "That account is already excluded.";
    return;
  }
  state.excluded.push(username);
  state.excluded.sort((left, right) => left.localeCompare(right));
  elements.excludeInput.value = "";
  await saveState();
  renderExclusions();
  renderResults();
}

async function clearImportedData() {
  if (!state.loaded.followers && !state.loaded.following) {
    setStatus("There is no imported data to clear.", "info");
    return;
  }
  const confirmed = window.confirm("Clear the imported followers and following data? Your excluded accounts will be kept.");
  if (!confirmed) return;
  state.followers = [];
  state.following = [];
  state.loaded = { followers: false, following: false };
  state.lastAnalyzedAt = null;
  await saveState();
  elements.search.value = "";
  renderResults();
  setStatus("Imported follower data cleared. Your excluded accounts were kept.", "success");
}

function bindEvents() {
  for (const button of document.querySelectorAll("[data-category]")) {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderResults();
    });
  }
  elements.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderResults, 120);
  });
  elements.loadMore.addEventListener("click", renderMore);
  elements.chooseFiles.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", () => importFiles(elements.fileInput.files));
  elements.exportCsv.addEventListener("click", exportCsv);
  elements.clearData.addEventListener("click", clearImportedData);
  elements.excludeForm.addEventListener("submit", addExclusion);

  elements.dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    elements.dropzone.classList.add("dragging");
  });
  elements.dropzone.addEventListener("dragleave", () => elements.dropzone.classList.remove("dragging"));
  elements.dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    elements.dropzone.classList.remove("dragging");
    importFiles(event.dataTransfer.files);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      elements.search.focus();
    }
  });
}

async function initialize() {
  bindEvents();
  try {
    await loadState();
  } catch (error) {
    setStatus(`Could not read locally saved data: ${error.message}`, "error");
  }
  renderExclusions();
  renderResults();
  if (!analysisReady()) {
    const loadedParts = [state.loaded.followers && "followers", state.loaded.following && "following"].filter(Boolean);
    if (loadedParts.length) setStatus(`Saved ${loadedParts.join(" and ")} data found. Import the missing file to run a comparison.`, "info");
  } else {
    setStatus("Your saved comparison is ready. Importing a category replaces that category only.", "success");
  }
}

initialize();
