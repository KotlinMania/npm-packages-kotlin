'use strict';
var aid = require('./aid/show'), ms = require('ms');
var units = ['', 'ms', 'msec', 'msecs', 'millisecond', 'milliseconds', 's', 'sec', 'secs', 'second', 'seconds', 'm', 'min', 'mins', 'minute', 'minutes', 'h', 'hr', 'hrs', 'hour', 'hours', 'd', 'day', 'days', 'w', 'week', 'weeks', 'y', 'yr', 'yrs', 'year', 'years', 'x', 'MS', 'Hours', 'ſ'];
var numbers = ['1', '-1', '1.5', '.5', '-.5', '0', '100', '1e3', '1.', '', ' 1', '10.25'];
units.forEach(function (u) { numbers.forEach(function (n) { aid.table('ms', ms, [[n + u], [n + ' ' + u]]); }); });
var values = [0, -0, 1, 499, 500, 999, 1000, 1499, 1500, 1501, 59999, 60000, 89999, 90000, 3599999, 3600000, 5400000, 86399999, 86400000, 129600000, 234234234, 1e12, 1e21, 0.5, 1.4999];
values.forEach(function (n) { aid.table('ms', ms, [[n], [-n], [n, { long: true }], [-n, { long: true }], [n, { long: false }]]); });
aid.table('ms', ms, [[undefined], [null], [''], [NaN], [Infinity], [-Infinity], [{}], [[]], [true], [function () {}], [new Array(102).join('1')], [new Array(101).join('1')], ['☃'], ['10-.5'], [{ a: 1 }, {}], [Object('1s')], [Object(1)]]);
