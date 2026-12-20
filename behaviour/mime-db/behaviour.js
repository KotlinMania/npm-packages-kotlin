'use strict';
var aid = require('./aid/show'), db = require('mime-db');
Object.keys(db).forEach(function (k) { print(k + ' ' + aid.show(db[k])); });
