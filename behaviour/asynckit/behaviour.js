'use strict';
var aid = require('./aid/show'), tick = require('./aid/clock'), kit = require('asynckit');
function later(ms) { return function (v, k, done) { if (typeof k === 'function') { done = k; k = '-'; } setTimeout(function () { print('  item ' + aid.show(v) + ' ' + k); done(v === 'bad' ? new Error('bad item') : null, v + '!'); }, ms(v)); }; }
var slow = later(function (v) { return 10 - String(v).length * 3; }), now = function (v, k, done) { if (typeof k === 'function') done = k; done(null, [v]); };
[[1, 22, 333], ['a', 'bad', 'ccc'], [], { x: 1, yy: 22, z: 'three' }, { x: 'bad', y: 2 }].forEach(function (list) {
  ['parallel', 'serial'].forEach(function (kind) { [slow, now].forEach(function (f) { aid.probe(kind + aid.show(list), function () { var got = 'nothing'; var stop = kit[kind](list, f, function (e, r) { got = [e, r]; }); tick(); return [got, typeof stop]; }); }); });
  aid.probe('serialOrdered' + aid.show(list), function () { var got; kit.serialOrdered(list, slow, function (a, b) { return a < b ? 1 : a > b ? -1 : 0; }, function (e, r) { got = [e, r]; }); tick(); return got; });
});
aid.probe('stopped', function () { var got; var stop = kit.parallel([1, 2, 3], slow, function (e, r) { got = [e, r]; }); stop(); tick(); return got; });
aid.probe('orders', function () { return [kit.serialOrdered.ascending(1, 2), kit.serialOrdered.descending(1, 2), kit.serialOrdered.ascending('b', 'a'), Object.keys(kit)]; });
