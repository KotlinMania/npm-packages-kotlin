'use strict';
var aid = require('./aid/show');
var f = { abs: require('math-intrinsics/abs'), floor: require('math-intrinsics/floor'), max: require('math-intrinsics/max'), min: require('math-intrinsics/min'), pow: require('math-intrinsics/pow'), round: require('math-intrinsics/round'), isNaN: require('math-intrinsics/isNaN'), isFinite: require('math-intrinsics/isFinite'), isInteger: require('math-intrinsics/isInteger'), isNegativeZero: require('math-intrinsics/isNegativeZero'), mod: require('math-intrinsics/mod'), sign: require('math-intrinsics/sign') };
// the standard leaves the last digit of a power to the engine
var pow = f.pow; f.pow = function (a, b) { var r = arguments.length < 2 ? pow(a) : pow(a, b); return Number.isInteger(r) ? r : Number(r.toPrecision(14)); };
var values = [0, -0, 1, -1, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3, -3, 7, 4294967296, 9007199254740991, -9007199254740992, 1e21, 5e-324, 1.7976931348623157e308, NaN, Infinity, -Infinity, '3', '', 'x', null, undefined, true, [], [2], {}, 0.49999999999999994];
Object.keys(f).forEach(function (n) { values.forEach(function (a) { aid.table(n, f[n], [[a]]); if (n === 'mod' || n === 'pow' || n === 'max' || n === 'min') values.forEach(function (b) { aid.table(n, f[n], [[a, b]]); }); }); aid.table(n, f[n], [[]]); });
aid.probe('constants', function () { return [require('math-intrinsics/constants/maxArrayLength'), require('math-intrinsics/constants/maxSafeInteger'), require('math-intrinsics/constants/maxValue')]; });
