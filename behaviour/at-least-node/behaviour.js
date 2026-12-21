'use strict';
var aid = require('./aid/show');
globalThis.process = { versions: { node: '14.5.2' } };
var atLeast = require('at-least-node');
aid.table('atLeast', atLeast, ['14.5.2', '14.5.1', '14.5.3', '14.4.9', '14.6.0', '13.99.99', '15.0.0', '4.0.0', '', 'x', '14', '14.5'].map(function (v) { return [v]; }).concat([[1], [undefined]]));
