'use strict';
var aid = require('./aid/show'), once = require('lodash.once');
aid.probe('once', function () { var n = 0, o = { f: once(function (a) { n++; return [a, this === o, n]; }) }; return [o.f(1), o.f(2), o.f(), n]; });
aid.probe('throws', function () { var n = 0, f = once(function () { n++; throw new Error('first'); }), got = []; try { f(); } catch (e) { got.push(e); } return [got, f(), n]; });
aid.probe('recursive', function () { var n = 0, f = once(function () { n++; return f() === undefined; }); return [f(), n]; });
aid.table('once', function (v) { return typeof once(v); }, require('./aid/values')().map(function (v) { return [v]; }));
