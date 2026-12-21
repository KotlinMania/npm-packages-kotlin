'use strict';
var aid = require('./aid/show'), has = require('hasown');
function P() { this.own = 1; } P.prototype.up = 2;
var s = Symbol('s'), o = { a: undefined, hasOwnProperty: 1 }; o[s] = 1;
aid.table('has', has, [[o, 'a'], [o, 'b'], [o, s], [o, 'hasOwnProperty'], [o, 'toString'], [new P(), 'own'], [new P(), 'up'], [[1, , 3], 0], [[1, , 3], 1], [[1], 'length'], ['ab', 1], ['ab', 2], ['ab', 'length'], [1, 'x'], [Object.create(null), 'x'], [function f(a) {}, 'name'], [null, 'a'], [undefined, 'a'], [o], []]);
aid.probe('hasown itself', function () { return [has.name, has.length, typeof has]; });
