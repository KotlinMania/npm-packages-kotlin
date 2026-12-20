'use strict';
var aid = require('./aid/show'), f = require('ecdsa-sig-formatter'), seed = 3;
function next(n) { seed = seed * 48271 % 2147483647; return seed % n; }
function half(n) { var h = []; for (var i = 0; i < n; i++) h.push(next(256)); if (!next(3)) h[0] = next(128); if (!next(4)) { h[0] = 0; h[1] = next(256); } if (!next(20)) h = h.map(function () { return 0; }); return h; }
[['ES256', 32], ['ES384', 48], ['ES512', 66]].forEach(function (a) {
  for (var i = 0; i < 150; i++) {
    var raw = Buffer.from(half(a[1]).concat(half(a[1])));
    aid.probe(a[0] + ' ' + i, function () { var der = f.joseToDer(raw, a[0]), back = f.derToJose(der, a[0]); return [der.toString('hex'), back, Buffer.from(back, 'base64').equals(raw), f.joseToDer(back, a[0]).equals(der)]; });
  }
  for (i = 0; i < 80; i++) {
    var broken = f.joseToDer(Buffer.from(half(a[1]).concat(half(a[1]))), a[0]); broken[next(next(2) ? 6 : broken.length)] = next(256);
    aid.probe('broken ' + a[0] + ' ' + i, function () { return f.derToJose(broken, a[0]); });
  }
});
aid.table('derToJose', f.derToJose, [['', 'ES256'], [5, 'ES256'], [undefined, 'ES256'], [Buffer.alloc(8), 'ES256'], ['MAYCAQECAQI=', 'ES256'], ['MAYCAQECAQI=', 'HS256'], ['MAYCAQECAQI='], [Buffer.from('3006020101020102', 'hex'), 'ES384'], [Buffer.from('30060201010201', 'hex'), 'ES384']]);
aid.table('joseToDer', f.joseToDer, [['', 'ES256'], [{}, 'ES256'], [Buffer.alloc(64), 'ES256'], [Buffer.alloc(64), 'ES384'], [Buffer.alloc(64, 255), 'ES256'], [Buffer.alloc(64), 'none']]);
