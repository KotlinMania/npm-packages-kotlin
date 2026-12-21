'use strict';
var aid = require('./aid/show'), f = require('lodash.isplainobject');
aid.table('isplainobject', f, require('./aid/values')().map(function (v) { return [v]; }).concat([[], [Object.create({ a: 1 })], [Object.create(Object.create(null))], [Object.create(Array.prototype)], [JSON], [Math], ['1.0'], [4294967296]]));
aid.probe('isplainobject itself', function () { return [f.name, f.length]; });
