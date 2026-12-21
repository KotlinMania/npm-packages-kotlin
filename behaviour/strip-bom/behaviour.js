'use strict';
var aid = require('./aid/show'), strip = require('strip-bom');
if (strip.default) strip = strip.default;
aid.table('strip', strip, [['\uFEFFunicorn'], ['unicorn'], [''], ['\uFEFF'], ['\uFEFF\uFEFFx'], ['x\uFEFF'], ['\uFFFEx'], [1], [undefined], [null], [{}], [Object('\uFEFFa')], []]);
aid.probe('strip itself', function () { return [strip.name, strip.length]; });
