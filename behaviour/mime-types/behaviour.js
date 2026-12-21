'use strict';
var aid = require('./aid/show'), m = require('mime-types'), db = require('mime-db');
['', 'html', '.html', 'a.HTML', '/a/b.tar.gz', 'a.b/', 'a.b/c', 'a.b//', '.', '..', './', 'a/.', 'a.js/.', 'a/..', '...', 'a.', 'a..', '.a', '.json', '/.json', 'x/.profile', 'x.json/.', 'a\\b.css', 'a b.css', '\u00e9.css', 'x.\ud83d', 'C:\\x.png', 'x.png?y', 'file', 5, null, undefined, {}, true].forEach(function (p) { aid.probe('lookup ' + aid.show(p), function () { return [m.lookup(p), m.contentType(p)]; }); });
var ext = require('path').extname;
['', 'a', 'a.b', 'a.b.c', '.a', '.a.b', 'a.', 'a..', '..', '...', '.', './a', 'a/b.c', 'a.b/c', 'a.b/', 'a.b//', 'a.b/.', 'a.b/..', '/', '//', '/.', '/.a', '/a.b', 'a/.b.', ' .b', 'a. b', 'a.\u00e9\u00e9', 'x\ud83d.y\ud83d', '..a', '..a.b', '...a'].forEach(function (p) { aid.probe('extname ' + aid.show(p), function () { return ext(p); }); });
aid.table('extname', ext, [[5], [undefined], [null], [{}]]);
Object.keys(db).forEach(function (t) { aid.probe(t, function () { return [m.charset(t), m.extension(t), m.contentType(t), m.extensions[t]]; }); });
Object.keys(m.types).forEach(function (e) { aid.probe('.' + e, function () { return [m.lookup(e), m.lookup('dir.x/file.' + e.toUpperCase()), m.contentType(e)]; }); });
['text/html; charset=UTF-8', 'TEXT/html', ' text/plain ', 'text/nope', 'nope', 'application/json;x', '', 5, null].forEach(function (t) { aid.probe('type ' + aid.show(t), function () { return [m.charset(t), m.extension(t), m.contentType(t)]; }); });
