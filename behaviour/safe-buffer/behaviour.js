'use strict';
var aid = require('./aid/show'), probe = aid.probe, Safe = require('safe-buffer'), B = Safe.Buffer;
probe('same class', function () { return [B === Buffer, Safe === require('buffer'), B.name, typeof B.from, typeof B.alloc, typeof B.allocUnsafe, typeof B.allocUnsafeSlow]; });
var encodings = ['utf8', 'UTF-8', 'hex', 'base64', 'base64url', 'latin1', 'binary', 'ascii', 'ucs2', 'utf16le', 'UTF-16LE', undefined];
var texts = ['', 'a', 'ab', 'abc', 'abcd', 'h\u00e9llo w\u00f6rld', '\ud83d\ude00 x', '\ud83d', 'x\ude00y', '\u0000\u0001\uffff', 'zz', '0g12', '0A0b', 'abc=', 'YQ==', 'YQ', 'YWI=YWI=', '=YWI', 'YW-_', 'YW+/', 'Y Q\n=', 'a.b.c', 'YW\u0141I', 'YW\u013dI', 'aGVsbG8gd29ybGQ', '-----BEGIN', 'ffFFfe', 'abcde'];
encodings.forEach(function (e) { texts.forEach(function (t) { probe('from ' + aid.show(t) + ' ' + e, function () { var b = B.from(t, e); return [b.toString('hex'), b.length, b.toString(e), B.byteLength(t, e)]; }); }); });
// the same numbers on both sides
var seed = 7; function next(n) { seed = seed * 48271 % 2147483647; return seed % n; }
for (var i = 0; i < 400; i++) {
  var bytes = [], n = next(40); for (var j = 0; j < n; j++) bytes.push(next(4) ? next(256) : 0xc0 + next(64));
  var b = B.from(bytes), e = encodings[next(encodings.length)];
  probe('bytes ' + i + ' ' + e, function () { return [b.toString(e), b.toString(e, next(8), next(44)), B.from(b.toString(e), e).toString('hex')]; });
}
var letters = 'ABCxyz019+/-_=\n\t .,\u00e9\u0141';
for (i = 0; i < 400; i++) { var s = ''; for (n = next(24); n > 0; n--) s += letters[next(next(3) ? 13 : letters.length)]; probe('loose base64 ' + aid.show(s), function () { return [B.from(s, 'base64').toString('hex'), B.from(s, 'base64url').length]; }); }
aid.table('from', B.from, [[5], [null], [undefined], [true], [{}], [{ length: 2, 0: 257, 1: -1 }], [{ length: 'x' }], [{ length: -1 }], [[1, 2.9, '3', 'x', 300, null]], [new Uint8Array([1, 2])], [{ type: 'Buffer', data: [1, 2, 3] }], [{ type: 'Buffer', data: 5 }], [Object('obj')], [Object(5)], ['a', 'nope'], ['a', 5], ['a', ''], ['a', null], [function f() {}], [[]], [{ valueOf: function () { return 'via valueOf'; } }], [B.from('copy')]], B);
aid.table('alloc', B.alloc, [[0], [3], [5, 'ab'], [5, 7], [4, 'ff0', 'hex'], [3, B.from('xyz1')], [3, ''], [3, 'zz', 'hex'], ['3'], [-1], [NaN], [1.5], [3, 1, 'utf8'], [2, 300], [2, 'a', 'nope']], B);
aid.table('allocUnsafe', function (n) { return B.allocUnsafe(n).length; }, [[0], [9], ['9'], [-1], [undefined]]);
aid.table('concat', B.concat, [[[]], [[B.from('a'), B.from('bc')]], [[B.from('a'), B.from('bc')], 2], [[B.from('a')], 4], [[new Uint8Array([9])]], [['a']], ['a'], [[B.from('a'), 5]], [[B.from('a')], -1], [[], 2]], B);
aid.table('isBuffer', B.isBuffer, [[B.from('')], [new Uint8Array(1)], ['a'], [null], [{}], [Object.create(B.prototype)]], B);
aid.table('isEncoding', B.isEncoding, [['utf8'], ['HEX'], ['nope'], [''], [5], ['Latin1'], ['utf16-le']], B);
aid.table('byteLength', B.byteLength, [['\u00e9'], ['abcd', 'hex'], ['abcd', 'nope'], [B.from('xyz')], [5], [undefined]], B);
aid.table('compare', B.compare, [[B.from('a'), B.from('b')], [B.from('b'), B.from('a')], [B.from('a'), B.from('a')], [B.from('a'), B.from('ab')], [B.from(''), B.from('')], ['a', B.from('a')], [B.from('a'), 'a']], B);
function copied(from, size) { var rest = Array.prototype.slice.call(arguments, 2), to = B.alloc(size, '.'), f = B.from(from); return [f.copy.apply(f, [to].concat(rest)), to.toString()]; }
aid.table('copy', copied, [['abc', 5], ['abc', 2], ['abc', 5, 1], ['abc', 5, 4], ['abc', 5, 5], ['abc', 5, 0, 1], ['abc', 5, 0, 1, 2], ['abc', 5, 0, 3], ['abc', 5, 0, 4], ['abc', 5, -1], ['abc', 5, 0, -1], ['abc', 5, 0, 2, 1], ['abc', 5, 0, 0, 9], ['abc', 5, 0, 0, -1], ['abc', 5, '1', '1'], ['', 2]]);
probe('copy onto itself', function () { var b = B.from('abcdef'); return [b.copy(b, 2), b.toString()]; });
probe('copy to text', function () { return B.from('a').copy('a'); });
probe('equals', function () { return [B.from('a').equals(B.from('a')), B.from('a').equals(B.from('b')), B.from('a').equals(new Uint8Array([97]))]; });
probe('equals text', function () { return B.from('a').equals('a'); });
probe('json', function () { return [JSON.stringify(B.from('hi')), JSON.stringify({ a: B.alloc(0) }), B.from(JSON.parse(JSON.stringify(B.from('hi')))).toString()]; });
probe('as an object', function () { var b = B.from([1, 2, 3]); b[0] = 258; b[7] = 1; b.name = 'n'; return [b, b[7], Object.keys(b), b instanceof Uint8Array, b instanceof B, Object.prototype.toString.call(b), b + '', String(b) === b.toString(), Array.from(b), b.join('-'), Object.getPrototypeOf(b) === B.prototype, b.constructor.name]; });
probe('walk', function () { var all = []; for (var x of B.from('abc')) all.push(x); return all; });
probe('own bytes', function () { var a = B.from('abc'), c = B.from(a); a[0] = 120; return [a.toString(), c.toString()]; });
probe('toString of another', function () { return B.prototype.toString.call(new Uint8Array([104, 105])); });
probe('a bad encoding', function () { return B.from('a').toString('nope'); });
probe('error parts', function () { try { B.from(5); } catch (e) { return [e.code, e.name, String(e), e.stack.split('\n')[0], Object.keys(e)]; } });
