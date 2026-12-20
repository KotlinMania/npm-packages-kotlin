'use strict';
var aid = require('./aid/show'), u = require('universalify');
// the half that takes a callback; a promise has no counterpart in the layer
var f = u.fromCallback(function named(a, b, done) { done(a ? null : new Error('no a'), [this && this.me, a, b]); });
aid.probe('fromCallback', function () { var got = []; f.call({ me: 1 }, 1, 2, function (e, r) { got.push(e, r); }); f(0, 2, function (e, r) { got.push(e, r); }); return [got, f.name, f.length, Object.keys(u)]; });
aid.probe('fromPromise', function () { var g = u.fromPromise(function other(a) { return { then: function (ok, no) { if (a) ok('yes ' + a); else no(new Error('no')); return this; } }; }), got = []; g(1, function (e, r) { got.push(e, r); }); g(0, function (e, r) { got.push(e, r); }); got.push(typeof g(1).then, g.name); return got; });
