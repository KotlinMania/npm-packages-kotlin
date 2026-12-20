'use strict';
var aid = require('./aid/show'), f = require('lodash.includes'), values = require('./aid/values')();
values.forEach(function (c) { [1, 'a', undefined, NaN, -0, 'x', null].forEach(function (v) { aid.table('includes', f, [[c, v], [c, v, 1], [c, v, -1], [c, v, '1'], [c, v, 99], [c, v, -99]]); }); });
aid.table('includes', f, [[[1, 2, 3], 1, 0, true], ['abcd', 'bc', 1], ['abcd', 'bc', 2], ['abcd', ''], [['a'], 'a', NaN], [], [[1], 1, {}], [[1], 1, Infinity], [['3'], 3], [values, values[25]]]);
