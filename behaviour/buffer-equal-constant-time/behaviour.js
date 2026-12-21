'use strict';
var aid = require('./aid/show'), eq = require('buffer-equal-constant-time'), b = function (s) { return Buffer.from(s); };
aid.table('equal', eq, [[b('a'), b('a')], [b('a'), b('b')], [b('a'), b('ab')], [b(''), b('')], ['a', 'a'], [b('a'), 'a'], [new Uint8Array([97]), b('a')], [null, b('a')], [], [b([255, 0, 1]), b([255, 0, 1])], [b([255, 0, 1]), b([255, 0, 2])]]);
