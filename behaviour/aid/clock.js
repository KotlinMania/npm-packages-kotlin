'use strict';
// Timers that a program runs by hand, in order of time, so that both sides do the same.
var queue = [], now = 0, last = 0;
function add(after, f, args) { var t = { id: ++last, at: now + (+after || 0), f: f, args: args, unref: function () { return t; }, ref: function () { return t; } }; queue.push(t); return t; }
function drop(t) { queue = queue.filter(function (q) { return q !== t; }); }
globalThis.setTimeout = function (f, ms) { return add(ms, f, Array.prototype.slice.call(arguments, 2)); };
globalThis.setImmediate = function (f) { return add(0, f, Array.prototype.slice.call(arguments, 1)); };
globalThis.clearTimeout = globalThis.clearImmediate = drop;
/** Run everything that is due, and what that adds, up to `most` steps. */
module.exports = function (most) {
  for (var n = 0; queue.length && n < (most || 10000); n++) {
    queue.sort(function (a, b) { return a.at - b.at || a.id - b.id; });
    var t = queue.shift(); now = t.at; t.f.apply(undefined, t.args);
  }
  return now;
};
