'use strict';
var aid = require('./aid/show'), probe = aid.probe, jwt = require('jsonwebtoken'), k = require('./aid/keys.json'), crypto = require('crypto');
var now = 1700000000, at = { clockTimestamp: now };
function merged(a, b) { return Object.assign({}, a, b); }
function error(f) { try { return f(); } catch (e) { return { name: e.name, message: e.message, kind: e instanceof jwt.JsonWebTokenError, expired: e.expiredAt, date: e.date, inner: e.inner && e.inner.message, own: Object.keys(e) }; } }
probe('names', function () { return Object.keys(jwt); });
var keys = { HS256: ['secret', 'secret'], HS384: [Buffer.from([1, 2, 255]), Buffer.from([1, 2, 255])], HS512: [crypto.createSecretKey(Buffer.from('object')), 'object'] };
['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512'].forEach(function (a, i) { keys[a] = [[k.rsa2048.pkcs8, k.rsa2048.pkcs1, crypto.createPrivateKey(k.rsa3072.pkcs8)][i % 3], [k.rsa2048.spki, k.rsa2048.cert, k.rsa3072.spki][i % 3]]; });
keys.ES256 = [k.p256.sec1, k.p256.cert]; keys.ES384 = [k.p384.pkcs8, k.p384.spki];
var payloads = [{ a: 1, iat: now }, { iat: now, exp: now + 10, nbf: now - 10, aud: ['x', 'y'], sub: 's', iss: 'i', jti: 'j' }, { iat: now, deep: { '\u00e9': [1.5, null, '\ud83d\ude00'] } }];
Object.keys(keys).forEach(function (alg) {
  var priv = keys[alg][0], pub = keys[alg][1];
  payloads.forEach(function (p, i) { probe(alg + ' payload ' + i, function () {
    var t = jwt.sign(p, priv, { algorithm: alg, keyid: 'id' + i, header: { extra: i } }), v = jwt.verify(t, pub, merged(at, { complete: i === 1 }));
    print('~ ' + JSON.stringify([alg, t]));
    if (v.signature && !/^(H|R)/.test(alg)) v.signature = v.signature.length;
    return [/^(H|R)/.test(alg) ? t : t.split('.').slice(0, 2), v, jwt.decode(t), p];
  }); });
  probe(alg + ' wrong algorithm', function () { var t = jwt.sign({ iat: now }, priv, { algorithm: alg }); return [error(function () { return jwt.verify(t, pub, { algorithms: ['HS256', 'RS256', 'ES256'].filter(function (a) { return a !== alg; }) }); }), error(function () { return jwt.verify(t.slice(0, -8) + 'AAAAAAAA', pub); }), error(function () { return jwt.verify(t, alg[0] === 'E' ? k.rsa2048.spki : k.p256.spki); }), error(function () { return jwt.verify(t, 'other'); })]; });
});
// keys that must not be taken
var other = Object.keys(keys);
other.forEach(function (alg) { other.forEach(function (from) { if (alg !== from && alg.slice(0, 2) !== from.slice(0, 2)) probe('sign ' + alg + ' with the key of ' + from, function () { return error(function () { return jwt.sign({ iat: now }, keys[from][0], { algorithm: alg }).length; }); }); }); });
[['a short RSA key', k.rsa1024.pkcs8, 'RS256'], ['a short RSA key, PS', k.rsa1024.pkcs1, 'PS256'], ['P-384 for ES256', k.p384.sec1, 'ES256'], ['Ed25519', k.ed25519.pkcs8, 'ES256'], ['a public key', k.rsa2048.spki, 'RS256'], ['a public key as a secret', k.rsa2048.spki, 'HS256'], ['a private key as a secret', k.rsa2048.pkcs8, 'HS256'], ['a locked key', k.rsa2048.locked, 'RS256'], ['a locked key, the old way', k.rsa2048.locked1, 'RS256'], ['a broken key', '-----BEGIN PRIVATE KEY-----\nMIIB\n-----END PRIVATE KEY-----', 'RS256'], ['text', 'text', 'RS256'], ['nothing', '', 'HS256'], ['null', null, 'HS256'], ['a number', 5, 'HS256'], ['an object', {}, 'HS256'], ['none with a key', 'x', 'none']].forEach(function (c) {
  probe('sign with ' + c[0], function () { return error(function () { return jwt.sign({ iat: now }, c[1], { algorithm: c[2] }); }); });
  probe('verify with ' + c[0], function () { return error(function () { return jwt.verify('eyJhbGciOiJIUzI1NiJ9.e30.AAAA', c[1]); }); });
});
probe('none', function () { var t = jwt.sign({ iat: now }, '', { algorithm: 'none' }); return [t, error(function () { return jwt.verify(t, ''); }), error(function () { return jwt.verify(t, 'x'); }), jwt.verify(t, '', { algorithms: ['none'] })]; });
// what sign takes
[{ expiresIn: 60 }, { expiresIn: '1h' }, { expiresIn: '2 days', notBefore: '10s' }, { expiresIn: 'x' }, { expiresIn: 1.5 }, { notBefore: -5 }, { audience: 'a' }, { audience: ['a', 'b'] }, { audience: 5 }, { issuer: 'i', subject: 's', jwtid: 'j' }, { issuer: 5 }, { noTimestamp: true }, { noTimestamp: 5 }, { keyid: 5 }, { header: 5 }, { header: { alg: 'HS512' } }, { algorithm: 'XX' }, { nope: 1 }, { encoding: 5 }, { mutatePayload: true }, { allowInsecureKeySizes: 1 }].forEach(function (o) {
  probe('sign ' + aid.show(o), function () { var p = { iat: now, q: 1 }, t = error(function () { return jwt.sign(p, 'secret', o); }); return [t, p, typeof t === 'string' && jwt.decode(t, { complete: true })]; });
  probe('sign text ' + aid.show(o), function () { return error(function () { return jwt.sign('text', 'secret', o); }); });
});
[undefined, null, 5, '', [], [1], 'text', Buffer.from('bytes'), { exp: 'x' }, { exp: now, iat: now }, { nbf: 'x' }, { iat: 'x' }, { iss: 1, iat: now }].forEach(function (p, i) { [{}, { expiresIn: 5 }, { issuer: 'i' }].forEach(function (o, j) { probe('payload ' + i + ' options ' + j, function () { return error(function () { var t = jwt.sign(p, 'secret', o); return typeof p === 'object' && !Buffer.isBuffer(p) && !(p && p.iat) ? t.split('.').length : t; }); }); }); });
// what verify looks at
var t = jwt.sign({ iat: now, exp: now + 100, nbf: now - 100, aud: ['x', 'abc'], iss: 'i', sub: 's', jti: 'j', nonce: 'n' }, 'secret');
[{}, { clockTimestamp: now + 100 }, { clockTimestamp: now + 99 }, { clockTimestamp: now - 101 }, { clockTimestamp: now + 105, clockTolerance: 10 }, { clockTimestamp: 'x' }, { clockTimestamp: now + 1000, ignoreExpiration: true }, { clockTimestamp: now - 1000, ignoreNotBefore: true }, { audience: 'x' }, { audience: 'z' }, { audience: /^a/ }, { audience: [/q/, 'x'] }, { issuer: 'i' }, { issuer: ['a', 'i'] }, { issuer: 'q' }, { subject: 's' }, { subject: 'q' }, { jwtid: 'j' }, { jwtid: 'q' }, { nonce: 'n' }, { nonce: 'q' }, { nonce: '' }, { nonce: 5 }, { maxAge: 10 }, { maxAge: '1m', clockTimestamp: now + 61 }, { maxAge: 'x' }, { algorithms: ['HS512'] }, { complete: true }, { allowInvalidAsymmetricKeyTypes: true }].forEach(function (o) { probe('verify ' + aid.show(o), function () { return error(function () { return jwt.verify(t, 'secret', merged(at, o)); }); }); });
aid.table('verify', function (x, s, o) { return error(function () { return jwt.verify(x, s, o); }); }, [[undefined, 'a'], ['', 'a'], [5, 'a'], ['a', 'a'], ['a.b', 'a'], ['a.b.c', 'a'], ['e30.e30.', 'a'], ['e30.e30.x', 'a'], [t, undefined], [t, ''], [t, null], [t + '.x', 'secret'], [t.replace('.', '..'), 'secret']]);
aid.table('decode', jwt.decode, [['a.b.c'], [''], [undefined], [5], ['eyJhbGciOiJub25lIn0.eyJhIjoxfQ.'], ['eyJhbGciOiJub25lIn0.eyJhIjoxfQ.', { complete: true }], ['eyJhbGciOiJub25lIn0.InRleHQi.'], ['eyJhbGciOiJub25lIn0.dGV4dA.']]);
probe('a callback', function () { var got = []; jwt.verify(t, 'secret', at, function (e, v) { got.push(e, v); }); jwt.verify(t, 'other', at, function (e, v) { got.push(e, v); }); jwt.verify(t, function (h, done) { got.push(h); done(null, 'secret'); }, at, function (e, v) { got.push(e, v); }); jwt.verify(t, function (h, done) { done(new Error('no key')); }, at, function (e, v) { got.push(e, v); }); return got; });
probe('a function as the key without a callback', function () { return jwt.verify(t, function () {}); });
probe('errors', function () { var e = new jwt.TokenExpiredError('m', 5), n = new jwt.NotBeforeError('m', 6), j = new jwt.JsonWebTokenError('m', new Error('in')); return [e.name, e.message, e.expiredAt, e instanceof jwt.JsonWebTokenError, e instanceof Error, n.date, j.inner, String(e), Object.keys(j)]; });
