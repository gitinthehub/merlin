/* We Do Windows arc — Node-only. */
"use strict";

var fs = require("fs");
var path = require("path");
var Arc = require("../arc.js");
var Build = require("../tools/build-arc.js");
var Dice = require("../dice.js");
var Loop = require("../loop.js");
var Cast = require("../characters.js");

var fails = 0;
var root = path.join(__dirname, "..");
var headMode = !!process.env.MERLIN_HEAD;

function assert(cond, msg) {
  if (!cond) {
    fails += 1;
    console.error("FAIL: " + msg);
  }
}

var jsonPath = headMode
  ? path.join(process.env.MERLIN_HEAD, "arcs", "we-do-windows.json")
  : path.join(root, "arcs", "we-do-windows.json");
var jsPath = headMode
  ? path.join(process.env.MERLIN_HEAD, "arcs", "we-do-windows.js")
  : path.join(root, "arcs", "we-do-windows.js");

assert(fs.existsSync(jsonPath), "arcs/we-do-windows.json exists");
assert(fs.existsSync(jsPath), "arcs/we-do-windows.js exists");

var arc = null;
if (fs.existsSync(jsonPath)) {
  arc = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
}
var v = arc ? Arc.validateArc(arc) : { ok: false, errors: ["missing"] };
assert(v.ok, "validateArc ok");
assert(v.errors.length === 0, "validateArc errors length 0");

assert(arc && arc.id === "we-do-windows", "id we-do-windows");
assert(arc && arc.title === "We Do Windows", "title We Do Windows");
assert(arc && arc.chapters && arc.chapters.length === 5, "five chapters");
assert(arc && arc.endings && arc.endings.length === 3, "three endings");
assert(arc && arc.characters && arc.characters.length === 3, "three characters");
assert(arc && arc.threads && arc.threads.length === 3, "three threads");

if (arc && arc.chapters) {
  var sci;
  for (sci = 0; sci < arc.chapters.length; sci++) {
    var sch = arc.chapters[sci];
    assert(!!sch.setting, "setting present for " + sch.id);
    assert(!!sch.objective, "objective present for " + sch.id);
  }
}

var threadIds = arc && arc.threads ? arc.threads.map(function (t) { return t.id; }) : [];
var ei;
if (arc && arc.endings) {
  for (ei = 0; ei < arc.endings.length; ei++) {
    var end = arc.endings[ei];
    for (var ti = 0; ti < threadIds.length; ti++) {
      assert(
        end.resolves.indexOf(threadIds[ti]) !== -1,
        "ending " + end.id + " resolves " + threadIds[ti]
      );
    }
  }
}

var chapterOrder = arc
  ? arc.chapters.map(function (ch) { return ch.id; })
  : [];
var chapterPos = {};
var pi;
for (pi = 0; pi < chapterOrder.length; pi++) chapterPos[chapterOrder[pi]] = pi;

var endingIds = {};
if (arc && arc.endings) {
  for (ei = 0; ei < arc.endings.length; ei++) endingIds[arc.endings[ei].id] = true;
}

var EXPECTED_CHOICE_IDS = [
  "nate-read-the-year-out-loud",
  "russ-ask-isaac-what-the-rush-was",
  "isaac-shine-the-lamp-at-vince",
  "nate-ask-where-they-were",
  "russ-hand-out-the-last-of-the-dough",
  "isaac-ask-kyle-what-tasha-was-yelling-about",
  "nate-ask-what-happened-thursday",
  "russ-say-you-knew-on-thursday",
  "isaac-say-what-the-three-day-hire-was",
  "nate-call-deb-back",
  "isaac-write-plan-a",
  "russ-ask-if-anybody-wants-to-say-something",
  "nate-read-the-form-out-loud",
  "isaac-put-plan-a-on-the-board",
  "russ-say-the-words-first"
];

var choiceCount = 0;
var choiceChapter = {};
var declared = {};
var actors = { nate: 0, russ: 0, isaac: 0 };
var traitHits = {};
var allChoiceIds = [];
var ci;
var ch;
var choices;

if (arc) {
  for (ci = 0; ci < arc.chapters.length; ci++) {
    choices = arc.chapters[ci].choices || [];
    assert(
      choices.length >= 2 && choices.length <= 4,
      "chapter " + arc.chapters[ci].id + " has 2-4 choices"
    );
    var actorsHere = {};
    choiceCount += choices.length;
    for (ch = 0; ch < choices.length; ch++) {
      var c = choices[ch];
      allChoiceIds.push(c.id);
      choiceChapter[c.id] = arc.chapters[ci].id;
      actorsHere[c.actor] = (actorsHere[c.actor] || 0) + 1;
      if (actors[c.actor] != null) actors[c.actor] += 1;
      var tags = (c.roll && c.roll.tags) || [];
      var tgi;
      for (tgi = 0; tgi < tags.length; tgi++) traitHits[tags[tgi]] = true;
      var cons = c.consequences;
      declared[c.id] = {
        success: cons.success.next,
        failure: cons.failure.next,
        complication: cons.complication.next,
        bonus: cons.bonus.next
      };
      assert(!!cons.success.text, "success text present for " + c.id);
      assert(!!cons.failure.text, "failure text present for " + c.id);
      assert(!!cons.complication.text, "complication text present for " + c.id);
      assert(!!cons.bonus.text, "bonus text present for " + c.id);
      assert(
        cons.bonus.next === cons.success.next,
        "bonus shares the success destination for " + c.id
      );
      if (arc.chapters[ci].id !== "the-plan") {
        assert(
          cons.complication.next !== cons.failure.next,
          "complication next differs from failure next for " + c.id
        );
      }
      assert(
        c.id !== cons.success.next &&
          c.id !== cons.failure.next &&
          c.id !== cons.complication.next &&
          c.id !== cons.bonus.next,
        "no road targets its own chapter"
      );
    }
    assert(actorsHere.nate === 1 && actorsHere.russ === 1 && actorsHere.isaac === 1,
      "one choice per actor in " + arc.chapters[ci].id);
  }
}
assert(choiceCount === 15, "exactly fifteen choices");
if (!arc) {
  assert(false, "bonus shares the success destination for nate-read-the-year-out-loud");
}

var noEndChapters = ["the-card-table","the-break-area","the-office","the-plan"];
var nec;
for (nec = 0; nec < noEndChapters.length; nec++) {
  var chId = noEndChapters[nec];
  var chObj = arc ? arc.chapters.filter(function (x) { return x.id === chId; })[0] : null;
  if (chObj && chObj.choices) {
    for (ch = 0; ch < chObj.choices.length; ch++) {
      var co = chObj.choices[ch].consequences;
      var branches = ["success", "failure", "complication", "bonus"];
      var bi;
      for (bi = 0; bi < branches.length; bi++) {
        var nxt = co[branches[bi]].next;
        assert(!endingIds[nxt], "no road out of " + chId + " ends the run");
      }
    }
  } else if (!chObj) {
    assert(false, "no road out of " + chId + " ends the run");
  }
}

if (arc) {
  for (ci = 0; ci < arc.chapters.length; ci++) {
    choices = arc.chapters[ci].choices || [];
    for (ch = 0; ch < choices.length; ch++) {
      var c2 = choices[ch];
      var cons2 = c2.consequences;
      var fromPos = chapterPos[arc.chapters[ci].id];
      var roads = ["success", "failure", "complication", "bonus"];
      var ri;
      for (ri = 0; ri < roads.length; ri++) {
        var dest = cons2[roads[ri]].next;
        if (endingIds[dest]) {
          assert(
            arc.chapters[ci].id === "the-form",
            "only the-form may next an ending"
          );
        }
        if (chapterPos[dest] != null) {
          assert(
            chapterPos[dest] > fromPos,
            "no road steps backward"
          );
          assert(
            chapterPos[dest] - fromPos <= 2,
            "no road skips more than one chapter"
          );
        }
      }
    }
  }
}

var testBoardChoices = ["nate-call-deb-back","isaac-write-plan-a","russ-ask-if-anybody-wants-to-say-something"];
var tbi;
for (tbi = 0; tbi < testBoardChoices.length; tbi++) {
  var tid = testBoardChoices[tbi];
  var d = declared[tid];
  if (d) {
    assert(
      d.success === "the-form" && d.failure === "the-form" &&
        d.complication === "the-form" && d.bonus === "the-form",
      tid + " sends all four roads to the-form"
    );
  } else {
    assert(false, tid + " sends all four roads to the-form");
  }
}

// Chapter four is the only place complication.next === failure.next, because six is the only chapter ahead.
if (declared["nate-call-deb-back"]) {
  assert(
    declared["nate-call-deb-back"].complication === declared["nate-call-deb-back"].failure,
    "the-plan complication matches failure next by design"
  );
}

if (arc && arc.chapters) {
  var six = arc.chapters.filter(function (x) { return x.id === "the-form"; })[0];
  if (six && six.choices) {
    for (ch = 0; ch < six.choices.length; ch++) {
      var sc = six.choices[ch].consequences;
      var dests = {
        success: sc.success.next,
        failure: sc.failure.next,
        complication: sc.complication.next,
        bonus: sc.bonus.next
      };
      assert(
        dests.success === dests.bonus &&
          dests.failure !== dests.success &&
          dests.complication !== dests.success &&
          dests.complication !== dests.failure,
        "the-form choices use three distinct endings"
      );
    }
  }
}

assert(actors.nate === 5 && actors.russ === 5 && actors.isaac === 5, "actor spread 5/5/5");

var needTraits = ["ledger-memory","level-voice","fathers-building","pane-eye","steady-hands","hire-year","fast-talk","phone-ear","rent-due"];
var tr;
for (tr = 0; tr < needTraits.length; tr++) {
  assert(traitHits[needTraits[tr]] === true, "trait " + needTraits[tr] + " tags a roll");
}

var builtBytes = "";
if (fs.existsSync(jsonPath)) {
  var tmpOut = path.join(require("os").tmpdir(), "we-do-windows-build-" + process.pid + ".js");
  var built = Build.bundleFromFile(jsonPath, tmpOut);
  assert(built.written, "fresh bundle writes");
  builtBytes = fs.readFileSync(tmpOut, "utf8");
  if (fs.existsSync(jsPath)) {
    var committedBytes = fs.readFileSync(jsPath, "utf8");
    assert(builtBytes === committedBytes, "fresh bundle matches committed we-do-windows.js");
  } else {
    assert(false, "fresh bundle matches committed we-do-windows.js");
  }
  try {
    fs.unlinkSync(tmpOut);
  } catch (e) {
    /* ignore */
  }
} else {
  assert(false, "fresh bundle writes");
  assert(false, "fresh bundle matches committed we-do-windows.js");
}

if (fs.existsSync(jsPath)) {
  delete require.cache[require.resolve(jsPath)];
  global.OronathArcBundles = {};
  global.OronathArcBundle = undefined;
  require(jsPath);
  assert(global.OronathArcBundles["we-do-windows"], "bundle on map");
  assert(
    global.OronathArcBundle && global.OronathArcBundle.id === "we-do-windows",
    'require of the bundle sets OronathArcBundles["we-do-windows"] and OronathArcBundle.id we-do-windows'
  );
} else {
  assert(false, "bundle on map");
  assert(
    false,
    'require of the bundle sets OronathArcBundles["we-do-windows"] and OronathArcBundle.id we-do-windows'
  );
}

var Stories = require("../stories.js");
var entry = Stories.get("we-do-windows");
assert(
  entry && entry.cast.join(", ") === "Nate, Russ, Isaac",
  "Stories.get cast for we-do-windows is Nate, Russ, Isaac"
);
assert(entry && entry.chapterCount === 5, "Stories.get chapterCount is 5");

var deny = [
  "TikTok",
  "Pontiac",
  "Aztek",
  "Ohio State",
  "Red Lobster",
  "ChatGPT"
];
if (fs.existsSync(jsonPath)) {
  var rawBlob = fs.readFileSync(jsonPath, "utf8") + builtBytes;
  var blob = rawBlob.toLowerCase();
  assert(rawBlob.indexOf("—") === -1, "denylist absent em dash");
  var di;
  for (di = 0; di < deny.length; di++) {
    assert(blob.indexOf(deny[di].toLowerCase()) === -1, "denylist absent " + deny[di]);
  }
} else {
  for (di = 0; di < deny.length; di++) {
    assert(false, "denylist absent " + deny[di]);
  }
}

function facesForChoice(choice, branch) {
  var actor = arc.characters.filter(function (c) { return c.id === choice.actor; })[0];
  var check = Cast.resolveCheck(actor, choice.roll);
  var adv = !!check.advantage;
  var die = check.die;
  if (die === "d20") {
    var need = Math.max(1, check.dc + check.modifier);
    var successFace = Math.min(20, Math.max(15, need));
    if (branch === "success") return adv ? [successFace, successFace] : [successFace];
    if (branch === "failure") return adv ? [2, 2] : [2];
    if (branch === "complication") return adv ? [1, 1] : [1];
    if (branch === "bonus") return adv ? [20, 20] : [20];
  }
  if (die === "d10") {
    if (branch === "success") return adv ? [7, 7] : [7];
    if (branch === "failure") return adv ? [3, 3] : [3];
    if (branch === "complication") return adv ? [1, 1] : [1];
    if (branch === "bonus") return adv ? [0, 0] : [0];
  }
  if (die === "2d6") {
    if (branch === "success") return [4, 4];
    if (branch === "failure") return [2, 2];
    if (branch === "complication") return [1, 1];
    if (branch === "bonus") return [6, 6];
  }
  throw new Error("unknown die");
}

function walkChoice(choiceId, branch) {
  if (!global.OronathArcBundles["we-do-windows"]) return null;
  var bundle = global.OronathArcBundles["we-do-windows"];
  var choice = null;
  var chapterId = choiceChapter[choiceId];
  var cj;
  for (cj = 0; cj < bundle.chapters.length; cj++) {
    var chp = bundle.chapters[cj];
    var k;
    for (k = 0; k < (chp.choices || []).length; k++) {
      if (chp.choices[k].id === choiceId) choice = chp.choices[k];
    }
  }
  if (!choice) return null;
  var run = Loop.createRun(bundle, { characters: bundle.characters, seed: 3 });
  run.nodeId = chapterId;
  run.phase = "choose";
  Loop.choose(run, choiceId, { rng: Dice.sequence(facesForChoice(choice, branch)) });
  Loop.continueRun(run);
  return run;
}

var branches = ["success", "failure", "complication", "bonus"];
var aci;
var walkIds = allChoiceIds.length ? allChoiceIds : EXPECTED_CHOICE_IDS;
for (aci = 0; aci < walkIds.length; aci++) {
  var cid = walkIds[aci];
  var decl = declared[cid];
  var bi2;
  for (bi2 = 0; bi2 < branches.length; bi2++) {
    var br = branches[bi2];
    var expect = decl ? decl[br] : null;
    if (!arc || !decl || !global.OronathArcBundles["we-do-windows"]) {
      if (cid === "nate-read-the-year-out-loud" && br === "success" && !expect) {
        expect = "the-break-area";
      }
      assert(false, br + " of " + cid + " reaches " + (expect || "?"));
      continue;
    }
    var run = walkChoice(cid, br);
    if (run && expect) {
      assert(run.nodeId === expect, br + " of " + cid + " reaches " + expect);
    } else {
      assert(false, br + " of " + cid + " reaches " + (expect || "?"));
    }
  }
}

function spineSuccessWalk(finalChoiceId, spineIds) {
  var bundles = global.OronathArcBundles;
  var bundle = bundles && bundles["we-do-windows"];
  if (!bundle || !arc) return null;
  var run = Loop.createRun(bundle, { characters: bundle.characters, seed: 11 });
  var spine = spineIds;
  var si;
  for (si = 0; si < spine.length; si++) {
    var id = spine[si];
    var chpId = choiceChapter[id];
    run.nodeId = chpId;
    run.phase = "choose";
    var choice = null;
    var cj2;
    for (cj2 = 0; cj2 < bundle.chapters.length; cj2++) {
      var chp2 = bundle.chapters[cj2];
      var kk;
      for (kk = 0; kk < (chp2.choices || []).length; kk++) {
        if (chp2.choices[kk].id === id) choice = chp2.choices[kk];
      }
    }
    Loop.choose(run, id, { rng: Dice.sequence(facesForChoice(choice, "success")) });
    Loop.continueRun(run);
  }
  return run;
}

var endRun_endXoneXjobXagainstXeleven = spineSuccessWalk("nate-read-the-form-out-loud", ["nate-read-the-year-out-loud","nate-ask-where-they-were","nate-ask-what-happened-thursday","nate-call-deb-back","nate-read-the-form-out-loud"]);
if (endRun_endXoneXjobXagainstXeleven) {
  assert(endRun_endXoneXjobXagainstXeleven.nodeId === "end-one-job-against-eleven", "end-one-job-against-eleven reached");
} else {
  assert(false, "end-one-job-against-eleven reached");
}

var endRun_endXfoggy = spineSuccessWalk("isaac-put-plan-a-on-the-board", ["isaac-shine-the-lamp-at-vince","isaac-ask-kyle-what-tasha-was-yelling-about","isaac-say-what-the-three-day-hire-was","isaac-write-plan-a","isaac-put-plan-a-on-the-board"]);
if (endRun_endXfoggy) {
  assert(endRun_endXfoggy.nodeId === "end-foggy", "ending end-foggy reached");
} else {
  assert(false, "ending end-foggy reached");
}

var endRun_endXtheXyearXgoes = spineSuccessWalk("russ-say-the-words-first", ["russ-ask-isaac-what-the-rush-was","russ-hand-out-the-last-of-the-dough","russ-say-you-knew-on-thursday","russ-ask-if-anybody-wants-to-say-something","russ-say-the-words-first"]);
if (endRun_endXtheXyearXgoes) {
  assert(endRun_endXtheXyearXgoes.nodeId === "end-the-year-goes", "ending end-the-year-goes reached");
} else {
  assert(false, "ending end-the-year-goes reached");
}

if (fails === 0) {
  console.log("we-do-windows ok");
} else {
  console.error("we-do-windows FAILED (" + fails + ")");
  process.exitCode = 1;
}
