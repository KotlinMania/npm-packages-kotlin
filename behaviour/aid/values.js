'use strict';
// One of most kinds of value that a library may be handed.
function P() { this.own = 1; } P.prototype.up = 2;
module.exports = function () {
  return [undefined, null, true, false, 0, -0, 1, -1, 1.5, 3, NaN, Infinity, -Infinity, 9007199254740993, 5e-324, '', 'a', 'abc', '  12px ', '3', '0x1F', '-0', 'ünïcode ☃ 𝒳', 'fooBar_baz-qux', [], [1, 2, 3], ['b', 'a', 'c'], [3, [1, [2]]], [, 1], {}, { a: 1 }, { a: 1, b: { c: [2, 3] } }, { length: 2, 0: 'x', 1: 'y' }, { length: 0 },
    new P(), Object.create(null), Object(1), Object('str'), Object(false), Symbol('s'), /re/gi, new Date(86400000), new Error('e'), function named(a, b) { return a; }, new Map([[1, 'one'], ['k', { v: 1 }]]), new Set([1, 'two', 1]), (function () { return arguments; })(1, 2)];
};
