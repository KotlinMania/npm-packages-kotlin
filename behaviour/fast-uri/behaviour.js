'use strict';
// The package's own tests hold it against `URL`. Here is `URL` itself, on random addresses.
var aid = require('./aid/show'), uri = require('fast-uri'), seed = 5;
function next(n) { seed = seed * 48271 % 2147483647; return (seed >> 8) % n; }
function pick(a) { return a[next(a.length)]; }
function look(u) { return [u.href, u.origin, u.protocol, u.username, u.password, u.host, u.hostname, u.port, u.pathname, u.search, u.hash, String(u), JSON.stringify(u)]; }
var schemes = ['http:', 'https:', 'HTTP:', 'ws:', 'ftp:', 'mailto:', 'urn:', 'a+b.c-1:'], after = ['//', '//', '/', ''];
var hosts = ['example.com', 'EXAMPLE.com', 'localhost', '127.0.0.1', '0x7f.1', '1.2.3', '256.1.1.1', '1.2.3.4.5', '[::1]', '[1:2:0:0:5:0:0:8]', '[::ffff:1.2.3.4]', '[::1', 'a b', 'a%20b', 'a%41b', 'b\u00fccher.de', 'a_b', 'a..b', 'a.', '', 'a<b', '%', '4294967295', '4294967296', '09.1', 'fa\u00df.de', '\u65e5\u672c\u8a9e\u3002jp', '-a-.b', 'a--b.c', '0x.1', '08', 'a%00b', new Array(70).join('l') + '.com'];
var users = ['', '', '', 'u@', 'u:p@', ':@', 'u:@', 'a@b@', '\u00e9:/@', 'u%20:p%zz@'], ports = ['', '', '', ':80', ':443', ':8080', ':', ':0', ':65535', ':65536', ':x', ':08'];
var paths = ['', '/', '/a/b', '/a/../b', '/./a/.', '/a/%2e%2E/b', '/a b', '/\u00e9', '/%zz', '/a//b', '/..', '\\a\\b', '/a;b=c', '/C:/x', '/C|/x', '/"<>`{}|^', 'x/y', '/\t\n a'], tails = ['', '', '?', '?a=b', "?a='b' c", '?\u00e9#', '#', '#a b`"<>', '?a#b?c#d', '#\u00e9', '?%zz&{}|'];
for (var i = 0; i < 4000; i++) {
  var t = pick(schemes) + pick(after) + pick(users) + pick(hosts) + pick(ports) + pick(paths) + pick(tails), base = [undefined, undefined, 'http://h.example/x/y?q#f', 'https://h.example', 'ftp://h.example/a/', 'nonsense'][next(6)];
  if (!next(6)) t = [' ' + t + ' ', '\u0000' + t, t.replace('/', '/\t')][next(3)];
  // addresses that the Rust `url` reads by the Standard and Node does not: the translation stops at those
  if (!/^[\s\0]*(https?|ws|ftp):/i.test(t) && /\/\s*\.|\\|:\/\/[^/]*$|:\/\/:?@?[:/?#]/.test(t)) continue;
  aid.probe(aid.show(t) + ' ' + base, function () { return look(base === undefined ? new URL(t) : new URL(t, base)); });
}
['http://xn--bcher-kva.de/', 'file:///C:/a/b', 'file:///etc/hosts', 'file://host/share', 'urn:isbn:1', 'mailto:a@b.c', 'javascript:a b', 'data:,x y'].forEach(function (t) { aid.probe(t, function () { return look(new URL(t)); }); });
aid.probe('an error', function () { try { new URL('x', 'y'); } catch (e) { return [e.name, e.code, e.input, e.base, e.message, Object.keys(e), e instanceof TypeError]; } });
aid.probe('without new', function () { return URL('http://a'); });
aid.table('normalize', uri.normalize, [['HTTP://Example.com:80/a/../b?c#d'], ['uri://www.example.org/red%09ros\u00e9#red'], ['']]);
