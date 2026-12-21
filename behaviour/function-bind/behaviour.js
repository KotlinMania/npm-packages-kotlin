'use strict';
// The package gives the host's own `bind`; its stand-in for a host without one compiles text, and stops by name here.
var aid = require('./aid/show'), bind = require('function-bind');
aid.probe('the same', function () { return bind === Function.prototype.bind; });
function add(a, b, c) { return [this, a, b, c]; }
aid.probe('bound', function () { var f = bind.call(add, 'this', 1, 2); return [f(3), f.name, f.length, f.call('other', 4)]; });
aid.probe('a method', function () { return bind.call(Function.prototype.call, Object.prototype.hasOwnProperty)({ a: 1 }, 'a'); });
aid.probe('made', function () { function P(x) { this.x = x; } var B = bind.call(P, null, 5); var b = new B(); return [b.x, b instanceof P, b instanceof B, 'prototype' in B]; });
[undefined, null, 1, 'a', {}].forEach(function (v) { aid.table('bind.call', function (x) { return bind.call(x); }, [[v]]); });
