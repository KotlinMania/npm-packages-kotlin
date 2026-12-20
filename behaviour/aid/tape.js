'use strict';
// Enough of `tape` and of `assert` to run the tests that a package carries. Every assertion prints its values.
var aid = require('./show'), show = aid.show, depth = 0;
function equal(a, b, seen) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b) || Object.prototype.toString.call(a) !== Object.prototype.toString.call(b)) return false;
  if (seen.some(function (p) { return p[0] === a && p[1] === b; })) return true;
  seen = seen.concat([[a, b]]);
  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp) return String(a) === String(b);
  if (a instanceof Error) return a.name === b.name && a.message === b.message;
  if (a instanceof Number || a instanceof String || a instanceof Boolean) { if (!Object.is(a.valueOf(), b.valueOf())) return false; }
  var k = Object.keys(a).sort(), l = Object.keys(b).sort();
  return k.length === l.length && k.every(function (x, i) { return x === l[i] && equal(a[x], b[x], seen); });
}
function say(ok, what, message) { print(new Array(depth + 1).join('  ') + (ok ? 'ok ' : 'NOT OK ') + what + (message === undefined ? '' : ' # ' + String(message))); return ok; }
function thrown(f) { try { f(); } catch (e) { return { e: e }; } }
function matches(e, want) {
  if (want === undefined || typeof want === 'string') return true;
  if (want instanceof RegExp) return want.test(String(e));
  if (typeof want === 'function') return want.prototype !== undefined && e instanceof want || Error.isPrototypeOf(want) === false && want.prototype === undefined && want(e) === true;
  return Object.keys(want).every(function (k) { return equal(e[k], want[k], []); });
}
var checks = {
  ok: function (v, m) { return say(!!v, 'ok ' + show(v), m); },
  notOk: function (v, m) { return say(!v, 'notOk ' + show(v), m); },
  equal: function (a, b, m) { return say(Object.is(a, b), 'equal ' + show(a) + ' ' + show(b), m); },
  notEqual: function (a, b, m) { return say(!Object.is(a, b), 'notEqual ' + show(a) + ' ' + show(b), m); },
  deepEqual: function (a, b, m) { return say(equal(a, b, []), 'deepEqual ' + show(a) + ' ' + show(b), m); },
  notDeepEqual: function (a, b, m) { return say(!equal(a, b, []), 'notDeepEqual ' + show(a) + ' ' + show(b), m); },
  match: function (s, r, m) { return say(r.test(s), 'match ' + show(s) + ' ' + String(r), m); },
  'throws': function (f, want, m) { var t = thrown(f); return say(!!t && matches(t.e, want), 'throws ' + (t ? show(t.e) : 'nothing'), typeof want === 'string' ? want : m); },
  doesNotThrow: function (f, want, m) { var t = thrown(f); return say(!t, 'doesNotThrow ' + (t ? show(t.e) : ''), typeof want === 'string' ? want : m); },
  pass: function (m) { return say(true, 'pass', m); },
  fail: function (m) { return say(false, 'fail', m); },
  comment: function (m) { say(true, 'comment', m); }
};
checks.is = checks.strictEqual = checks.equal; checks.not = checks.notStrictEqual = checks.notEqual; checks.same = checks.deepStrictEqual = checks.deepEqual; checks.notSame = checks.notDeepEqual;
function run(name, options, body) {
  if (typeof options === 'function') { body = options; options = {}; }
  if (options && options.skip) { say(true, 'skipped', name); return; }
  print(new Array(depth + 1).join('  ') + '# ' + name);
  var t = Object.create(checks), ended = 0, inner = 0, count = 0, plan, after = [];
  Object.keys(checks).forEach(function (k) { t[k] = function () { count++; return checks[k].apply(checks, arguments); }; });
  t.test = function (n, o, b) { count++; inner++; run(n, o, b); };
  t.end = function (e) { ended++; if (e) say(false, 'end', e); };
  t.plan = function (n) { plan = n; };
  t.teardown = function (f) { after.push(f); };
  t.skip = function (m) { say(true, 'skip', m); };
  depth++;
  try { body(t); } catch (e) { say(false, 'threw ' + show(e), name); }
  after.forEach(function (f) { f(); });
  if (plan !== undefined && plan !== count) say(false, 'planned ' + plan + ', made ' + count, name);
  if (plan === undefined && ended !== 1 && !(inner && !ended)) say(false, 'ended ' + ended + ' times', name);
  depth--;
}
run.test = run;
run.skip = function (name) { say(true, 'skipped', name); };
/** The same checks as a function, as `assert` has them. */
function assert(v, m) { return checks.ok(v, m); }
Object.keys(checks).forEach(function (k) { assert[k] = checks[k]; });
run.assert = assert;
/** What a test for mocha expects to find. */
var before = [];
run.mocha = function () {
  var after = [];
  globalThis.describe = function (name, f) { print('# ' + name); var n = before.length, m = after.length; f(); before.length = n; after.splice(m).forEach(function (g) { g(); }); };
  // the tests of a group run as they are read, so what is to come before them can run at once
  globalThis.before = function (f) { f(); };
  globalThis.after = function (f) { after.push(f); };
  globalThis.beforeEach = function (f) { before.push(f); };
  globalThis.it = function (name, f) { print('# it ' + name); before.forEach(function (b) { b(); }); try { f(); } catch (e) { say(false, 'threw ' + show(e), name); } };
};
module.exports = run;
