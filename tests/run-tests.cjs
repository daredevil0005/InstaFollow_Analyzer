const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const coreContext = { globalThis: {} };
vm.runInNewContext(fs.readFileSync("core.js", "utf8"), coreContext);
const core = coreContext.globalThis.InstaFollowCore;

function runWorker(fileName, jsonText) {
  let response;
  const context = {
    self: {
      postMessage(message) { response = message; }
    }
  };
  vm.runInNewContext(fs.readFileSync("parser-worker.js", "utf8"), context);
  context.self.onmessage({ data: { id: 7, fileName, text: jsonText } });
  return response;
}

const followers = runWorker("followers_1.json", JSON.stringify([
  { title: "alice", string_list_data: [{ value: "alice", href: "https://www.instagram.com/alice/", timestamp: 1 }] },
  { string_list_data: [{ value: "Bobby_2" }] },
  { title: "alice", string_list_data: [{ value: "alice" }] }
]));
assert.equal(followers.ok, true);
assert.deepEqual(Array.from(followers.usernames), ["alice", "bobby_2"]);

const following = runWorker("following.json", JSON.stringify({ relationships_following: [
  { title: "alice", string_list_data: [{ value: "alice" }] },
  { string_list_data: [{ value: "carol.3" }] },
  { string_list_data: [{ value: "Bobby_2" }] }
]}));
assert.equal(following.ok, true);
assert.equal(following.category, "following");

const empty = runWorker("followers_2.json", "[]");
assert.equal(empty.ok, true);
assert.deepEqual(Array.from(empty.usernames), []);
assert.equal(runWorker("following.json", "{bad json").ok, false);
assert.equal(runWorker("other.json", "[]").ok, false);
assert.equal(runWorker("followers_1.json", "[{}]").ok, false);

const analysis = core.analyze(["alice", "bobby_2", "dave"], ["alice", "carol.3", "Bobby_2"], []);
assert.deepEqual(Array.from(analysis.visible.notFollowingBack), ["carol.3"]);
assert.deepEqual(Array.from(analysis.visible.mutual), ["alice", "Bobby_2"]);
assert.deepEqual(Array.from(analysis.visible.fans), ["dave"]);
const excluded = core.analyze(["alice", "bobby_2", "dave"], ["alice", "carol.3", "Bobby_2"], ["ALICE", "dave"]);
assert.deepEqual(Array.from(excluded.visible.mutual), ["Bobby_2"]);
assert.deepEqual(Array.from(excluded.visible.fans), []);
assert.deepEqual(Array.from(core.search(["alice", "carol.3"], "CAR")), ["carol.3"]);
assert.match(core.csvCell("=1+1"), /^"'=1\+1"$/);
assert.equal(core.csvCell('name,"quoted"'), '"name,""quoted"""');
assert.match(core.toCsv(analysis), /"Don't follow back","carol\.3"/);

console.log("All parser, comparison, exclusion, search, and CSV checks passed.");
