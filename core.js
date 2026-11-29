(function (root) {
  "use strict";

  const CATEGORY_LABELS = {
    notFollowingBack: "Don't follow back",
    mutual: "Mutual followers",
    fans: "Fans"
  };

  function keyOf(username) {
    return String(username).toLocaleLowerCase("en-US");
  }

  function analyze(followers, following, excluded) {
    const followerByKey = new Map(followers.map((name) => [keyOf(name), name]));
    const followingByKey = new Map(following.map((name) => [keyOf(name), name]));
    const excludedKeys = new Set(excluded.map(keyOf));
    const all = {
      notFollowingBack: following.filter((name) => !followerByKey.has(keyOf(name))),
      mutual: following.filter((name) => followerByKey.has(keyOf(name))),
      fans: followers.filter((name) => !followingByKey.has(keyOf(name)))
    };
    const visible = Object.fromEntries(
      Object.entries(all).map(([category, names]) => [category, names.filter((name) => !excludedKeys.has(keyOf(name)))])
    );
    return { all, visible, excludedKeys, labels: CATEGORY_LABELS };
  }

  function search(names, query) {
    const needle = String(query || "").trim().toLocaleLowerCase("en-US");
    return needle ? names.filter((name) => name.toLocaleLowerCase("en-US").includes(needle)) : names;
  }

  function csvCell(value) {
    let safe = String(value ?? "");
    if (/^[\t\r ]*[=+\-@]/.test(safe)) safe = `'${safe}`;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function toCsv(analysis) {
    const lines = [["category", "username"].map(csvCell).join(",")];
    for (const category of Object.keys(CATEGORY_LABELS)) {
      for (const username of analysis.visible[category] || []) {
        lines.push([CATEGORY_LABELS[category], username].map(csvCell).join(","));
      }
    }
    return `\uFEFF${lines.join("\r\n")}`;
  }

  root.InstaFollowCore = Object.freeze({ CATEGORY_LABELS, keyOf, analyze, search, csvCell, toCsv });
})(typeof globalThis === "undefined" ? self : globalThis);
