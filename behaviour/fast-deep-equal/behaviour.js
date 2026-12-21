'use strict';
var aid = require('./aid/show'), equal = require('fast-deep-equal');
function F() { this.a = 1; }
function G(v) { this.v = v; } G.prototype.valueOf = function () { return this.v; };
function H(v) { this.v = v; } H.prototype.toString = function () { return 'H' + this.v; };
var f = function () {}, cyclicFree = { a: [1, { b: 2 }] };
var values = [undefined, null, 0, -0, 1, NaN, '', 'a', '0', true, false, [], [1], [1, 2], [2, 1], [undefined], [, 1], {}, { a: 1 }, { b: 1 }, { a: undefined }, { a: 1, b: 2 }, { b: 2, a: 1 },
  { a: 1, b: undefined }, cyclicFree, { a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }, new Date(0), new Date(0), new Date(1), new Date(NaN), /a/g, /a/g, /a/i, /b/g, f, function () {}, new F(), new F(), new G(1), new G(1), new G(2),
  new H(1), new H(1), new H(2), Object.create(null), Object(1), Object(1), Object(2), Object('a'), Symbol.iterator, { length: 0 }, { 0: 1, length: 1 }, { constructor: 1 }, { valueOf: 1 }, { toString: 'x' }, { a: { b: { c: [null, undefined] } } }, { a: { b: { c: [null, null] } } }];
values.forEach(function (a, i) { values.forEach(function (b, j) { aid.probe(i + ' ' + j, function () { return equal(a, b); }); }); });
