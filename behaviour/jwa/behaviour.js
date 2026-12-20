'use strict';
var aid = require('./aid/show'), probe = aid.probe, jwa = require('jwa'), k = require('./aid/keys.json'), crypto = require('crypto');
aid.table('jwa', function (a) { return Object.keys(jwa(a)); }, [['HS256'], ['ES512'], ['none'], ['hs256'], ['HS257'], ['%s'], ['']]);
var text = k.text, parts = [text, '', { a: 1, b: [null] }, Buffer.from(text), 5];
['HS256', 'HS384', 'HS512'].forEach(function (a) {
  var by = jwa(a);
  ['secret', '', Buffer.from([0, 255, 3]), crypto.createSecretKey(Buffer.from('secret')), new Array(300).join('long')].forEach(function (s, i) {
    parts.forEach(function (p, j) { probe(a + ' secret ' + i + ' part ' + j, function () { var sig = by.sign(p, s); return [sig, by.verify(p, sig, s), by.verify(p, sig, 'other'), by.verify('other', sig, s), by.verify(p, sig.slice(1), s)]; }); });
  });
  aid.table(a + ' bad secret', function (s) { return by.sign('a', s); }, [[5], [undefined], [null], [{}], [[]]]);
  probe(a + ' private key object', function () { return by.sign('a', crypto.createPrivateKey(k.rsa2048.pkcs8)); });
});
var keys = { RS: [['pkcs8', 'pkcs1'], ['spki', 'pub1', 'cert', 'pkcs8']], PS: [['pkcs8', 'pkcs1'], ['spki', 'cert', 'pkcs1']], ES: [['pkcs8', 'sec1'], ['spki', 'sec1']] };
['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384'].forEach(function (a) {
  var by = jwa(a), of = a[0] === 'E' ? k['p' + a.slice(2)] : k.rsa2048, kinds = keys[a.slice(0, 2)], given = k.signed[a];
  if (a[0] === 'E') given = require('ecdsa-sig-formatter').derToJose(given, a);
  kinds[1].forEach(function (pub) { probe(a + " Node's signature by " + pub, function () { return [by.verify(text, given, of[pub]), by.verify(text + '.', given, of[pub]), by.verify(text, given, crypto.createPublicKey(of[pub])), by.verify(text, given, Buffer.from(of[pub]))]; }); });
  kinds[0].forEach(function (priv) {
    parts.forEach(function (p, j) {
      probe(a + ' ' + priv + ' part ' + j, function () {
        var sig = by.sign(p, of[priv]), again = by.sign(p, crypto.createPrivateKey(of[priv]));
        if (p !== p + '') p = Buffer.isBuffer(p) ? p.toString() : JSON.stringify(p);
        print('~ ' + JSON.stringify([a, p, sig]));
        return [a[0] === 'R' ? sig : sig.length, kinds[1].map(function (pub) { return by.verify(p, sig, of[pub]) && by.verify(p, again, of[pub]); }), by.verify(p + '.', sig, of.spki)];
      });
    });
  });
  aid.table(a + ' bad key', function (x) { return by.sign('a', x); }, [[5], [undefined], ['text'], [of.spki], [''], [null], [{ key: of.pkcs8 }], [{ key: 5 }]].filter(function (r) { return !(r[0] && r[0].key && a[0] !== 'P'); }));
  aid.table(a + ' bad public key', function (x) { return by.verify('a', given, x); }, [[5], [undefined], ['text'], [{}], [null], ['']]);
  probe(a + ' secret object as a public key', function () { return by.verify('a', given, crypto.createSecretKey(Buffer.from('a'))); });
  probe(a + ' bad signature', function () { return ['', 'AAAA', given.slice(2)].map(function (s) { try { return by.verify(text, s, of.spki); } catch (e) { return e.message; } }); });
});
probe('RS with a 3072 bit key', function () { var by = jwa('RS256'), s = by.sign(text, k.rsa3072.pkcs8); return [s, by.verify(text, s, k.rsa3072.spki), by.verify(text, s, k.rsa2048.spki)]; });
probe('locked', function () { return jwa('RS256').sign('a', k.rsa2048.locked); });
probe('locked, the old way', function () { return jwa('RS256').sign('a', k.rsa2048.locked1); });
probe('key behind other text', function () { return jwa('RS256').sign('a', 'Bag Attributes\n  x: 1\n' + k.p256.spki + k.rsa2048.pkcs8) === jwa('RS256').sign('a', k.rsa2048.pkcs8); });
probe('none', function () { var n = jwa('none'); return [n.sign('a'), n.verify('a', ''), n.verify('a', 'x')]; });
// the objects of keys
Object.keys(k).forEach(function (name) { var of = k[name]; if (typeof of !== 'object' || name === 'signed') return; Object.keys(of).forEach(function (form) {
  ['createPrivateKey', 'createPublicKey', 'createSecretKey'].forEach(function (make) { probe(make + ' ' + name + ' ' + form, function () {
    var o = crypto[make](make === 'createSecretKey' ? Buffer.from(of[form]) : of[form]), d = o.asymmetricKeyDetails;
    return [o.type, o.asymmetricKeyType, d && d.modulusLength, d && d.namedCurve, o.symmetricKeySize, typeof o.export, o instanceof crypto.KeyObject, o.constructor.name, Object.prototype.toString.call(o)];
  }); });
}); });
var odd = ['', 'abc', '-----BEGIN PRIVATE KEY-----\nMIIB\n-----END PRIVATE KEY-----\n', '-----BEGIN THING-----\nMIIB\n-----END THING-----\n', Buffer.from('abc'), 12, undefined, null, {}, [1], function g() {}, { key: 'abc' }, { key: 5 }, k.rsa2048.pkcs8.replace(/\n/g, ''), k.rsa2048.pkcs8.replace(/\n/g, '\\n')];
['createPrivateKey', 'createPublicKey', 'createSecretKey'].forEach(function (make) { odd.forEach(function (v, i) { probe(make + ' odd ' + i, function () { var o = crypto[make](v); return [o.type, o.symmetricKeySize]; }); }); });
probe('key objects of key objects', function () { var p = crypto.createPrivateKey(k.p256.pkcs8); return [crypto.createPublicKey(p).type, crypto.createPublicKey({ key: p }).type]; });
['createPrivateKey', 'createPublicKey', 'createSecretKey'].forEach(function (make) { ['createPrivateKey', 'createPublicKey'].forEach(function (from) { probe(make + ' of ' + from, function () { return crypto[make](crypto[from](k.rsa2048.pkcs8)).type; }); }); });
aid.table('timingSafeEqual', crypto.timingSafeEqual, [[Buffer.from('ab'), Buffer.from('ab')], [Buffer.from('ab'), Buffer.from('ac')], [Buffer.from('a'), Buffer.from('ab')], ['a', Buffer.from('a')], [Buffer.from('a'), 5], [Buffer.alloc(0), Buffer.alloc(0)]]);
probe('hmac', function () { var h = crypto.createHmac('SHA1', 'key'); return [h.update('a') === h, h.update('62', 'hex').update(Buffer.from('c')).digest('hex'), h.digest('hex'), h.constructor.name]; });
probe('hmac after digest', function () { var h = crypto.createHmac('sha256', 'key'); h.digest(); h.update('a'); });
aid.table('createHmac', function (a, b) { return crypto.createHmac(a, b).digest().toString('base64'); }, [['sha256', 'a'], ['sha256', 5], ['sha256'], ['sha512', Buffer.from('a')], [5, 'a']]);
