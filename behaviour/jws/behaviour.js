'use strict';
var aid = require('./aid/show'), probe = aid.probe, jws = require('jws'), k = require('./aid/keys.json'), crypto = require('crypto');
probe('names', function () { return [Object.keys(jws), jws.ALGORITHMS]; });
var payloads = ['text', '{"a":1}', { a: 1, '\u00e9': '\ud83d\ude00' }, Buffer.from([0, 200, 13]), 5, 'h\u00e9'];
var keys = { HS: ['secret', 'secret'], RS: [k.rsa2048.pkcs8, k.rsa2048.spki], PS: [k.rsa2048.pkcs1, k.rsa2048.cert] };
jws.ALGORITHMS.forEach(function (alg) {
  if (alg === 'ES512') return;
  var of = alg[0] === 'E' ? [k['p' + alg.slice(2)].pkcs8, k['p' + alg.slice(2)].spki] : keys[alg.slice(0, 2)];
  payloads.forEach(function (p, i) { [undefined, 'latin1', 'base64'].forEach(function (encoding) {
    if (encoding && i !== 5 && i !== 0) return;
    probe(alg + ' ' + i + ' ' + encoding, function () {
      var t = jws.sign({ header: { alg: alg, typ: i === 1 ? 'JWT' : undefined, 'k\u00e9': 1 }, payload: p, secret: of[0], encoding: encoding }), fixed = /^(H|R)/.test(alg) ? t : t.split('.').slice(0, 2);
      print('~ ' + JSON.stringify([alg, t]));
      var d = jws.decode(t); d.signature = [d.signature === t.split('.')[2], fixed === t ? d.signature : d.signature.length];
      return [fixed, jws.isValid(t), d, jws.verify(t, alg, of[1]), jws.verify(t.slice(0, -6) + 'AAAAAA', alg, of[1]), jws.verify(t.replace('.', '.A'), alg, of[1])];
    });
  }); });
});
probe('none', function () { var t = jws.sign({ header: { alg: 'none' }, payload: 'x' }); return [t, jws.decode(t), jws.verify(t, 'none'), jws.isValid(t)]; });
aid.table('decode', jws.decode, [['a.b.c'], ['eyJhbGciOiJub25lIn0.eyJhIjoxfQ.'], ['eyJhbGciOiJub25lIn0.eyJhIjoxfQ.', { json: true }], ['eyJhbGciOiJub25lIn0.YQ.', { json: true }], ['eyJhbGciOiJub25lIn0..'], ['x'], [''], [5], [{}], ['bnVsbA.YQ.'], ['e30.YQ.x']]);
aid.table('isValid', jws.isValid, [['a.b.c'], ['e30.YQ.'], ['e30.YQ'], ['e30.Y Q.'], [''], ['e30.YQ.x.y'], [undefined]]);
aid.table('verify', jws.verify, [['e30.YQ.x', 'HS256', 'a'], ['e30.YQ.x'], ['e30.YQ.x', 'HS999', 'a'], ['e30.YQ.x', 'HS256'], ['e30.YQ.x', 'HS256', 5], ['e30.YQ.x', 'ES256', k.p256.spki]]);
probe('missing algorithm', function () { try { jws.verify('e30.YQ.x'); } catch (e) { return [e.code, e.message]; } });
probe('sign without a key', function () { return jws.sign({ header: { alg: 'HS256' }, payload: 'x' }); });
probe('key in an object', function () { return jws.sign({ header: { alg: 'RS256' }, payload: 'x', privateKey: { key: k.rsa2048.pkcs8, passphrase: 'not needed' } }) === jws.sign({ header: { alg: 'RS256' }, payload: 'x', privateKey: crypto.createPrivateKey(k.rsa2048.pkcs1) }); });
probe('header of bytes', function () { return jws.sign({ header: { alg: 'HS256', x: '\u00ff' }, payload: Buffer.from('p'), secret: Buffer.from('s') }); });
// A token that holds no JSON gives the parser's own error. The same broken texts on both sides.
var seed = 11; function next(n) { seed = seed * 48271 % 2147483647; return (seed >> 8) % n; }
var whole = ['{"a":[1,2.5,-3e+7,{"b":null}],"c\\u00e9\\n":"text"}', '[true,false,null,"a\\"b",0,-0.1]', '{\n  "x": {"y": []},\r\n  "z": 1E5\r}', '"one \\ud83d\\ude00 text"', '[[[[[[]]]]]]', '-12.5e-3', '{}'];
var marks = '{}[]",:\\\n\r\t -+.0159eEuatrfnlsNx\u00e9\u0000\ud83d';
for (var i = 0; i < 3000; i++) {
  var t = whole[next(whole.length)], at;
  for (var k = 1 + next(2); k > 0; k--) { at = next(t.length + 1); t = [t.slice(0, at), t.slice(0, at) + marks[next(marks.length)] + t.slice(at), t.slice(0, at) + marks[next(marks.length)] + t.slice(at + 1), t.slice(0, at) + t.slice(at + 1), t.slice(at)][next(5)]; }
  probe('json ' + i, function () { return JSON.parse(t); });
}
['', 'NaN', 'undefined', 'Infinity', '[object Object]', 'nul', 'nulx', '"\\u12', '"\\', '01', '-01', '1.', '1e+', '[1,]', '{"a":1,}', '"\u0007"'].forEach(function (t) { probe('json ' + aid.show(t), function () { return JSON.parse(t); }); });
