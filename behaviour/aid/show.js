'use strict';
// Writes any JavaScript value as one line, the same way in Node and in the translation. `print` is given by each side.
var own = Object.prototype.hasOwnProperty, tag = Object.prototype.toString;
function text(s) { return JSON.stringify(s); }
function show(v, within) {
  within = within || [];
  if (typeof v === 'string') return text(v);
  if (typeof v === 'number') return v === 0 && 1 / v < 0 ? '-0' : String(v);
  if (v === null || typeof v !== 'object' && typeof v !== 'function') return String(v);
  if (within.indexOf(v) >= 0) return '<within ' + (within.length - within.indexOf(v)) + '>';
  if (within.length > 12) return '<deep>';
  var inner = within.concat([v]), kind = tag.call(v), out = [], head = '';
  if (kind === '[object Error]' || v instanceof Error) return v.name + ': ' + v.message;
  if (typeof v === 'function') head = 'function ' + v.name + '/' + v.length + ' ';
  else if (kind === '[object Date]') return 'Date ' + (isNaN(v.getTime()) ? 'invalid' : v.toISOString());
  else if (kind === '[object RegExp]') return String(v) + '@' + v.lastIndex;
  else if (kind === '[object Number]' || kind === '[object String]' || kind === '[object Boolean]') head = 'Object(' + show(v.valueOf(), inner) + ') ';
  else if (v instanceof Map) { v.forEach(function (x, k) { out.push(show(k, inner) + ' => ' + show(x, inner)); }); head = 'Map '; }
  else if (v instanceof Set) { v.forEach(function (x) { out.push(show(x, inner)); }); head = 'Set '; }
  else if (Array.isArray(v)) {
    for (var i = 0; i < v.length; i++) out.push(own.call(v, i) ? show(v[i], inner) : '<hole>');
    var more = Object.keys(v).filter(function (k) { return String(k >>> 0) !== k; });
    more.forEach(function (k) { out.push(k + ': ' + show(v[k], inner)); });
    return '[' + out.join(', ') + ']';
  } else {
    var p = Object.getPrototypeOf(v);
    if (p === null) head = 'null-proto ';
    else if (p !== Object.prototype) head = (typeof p.constructor === 'function' ? p.constructor.name : '?') + ' ';
  }
  // V8 adds `stackTraceLimit` to Error; the language has no such thing
  var names = Object.keys(v).filter(function (k) { return k !== 'stackTraceLimit'; });
  if (!(kind === '[object String]')) names.forEach(function (k) {
    var d = Object.getOwnPropertyDescriptor(v, k);
    out.push((/^[\w$]+$/.test(k) ? k : text(k)) + ': ' + (d.get || d.set ? '<accessor>' : show(d.value, inner)));
  });
  Object.getOwnPropertySymbols(v).forEach(function (s) { if (Object.prototype.propertyIsEnumerable.call(v, s)) out.push(String(s) + ': ' + show(v[s], inner)); });
  return head === '' || out.length || head.indexOf('function') !== 0 ? head + '{' + out.join(', ') + '}' : head.trim();
}
/** One line: what `f` gives, or what it throws. */
function probe(name, f) {
  var r;
  try { r = show(f()); } catch (e) { r = 'throws ' + (e && typeof e === 'object' && e.name ? e.name + ': ' + e.message : show(e)); }
  print(name + ' -> ' + r);
}
/** A call of `f` with each list of arguments. */
function table(name, f, rows, self) { rows.forEach(function (args) { probe(name + '(' + args.map(function (a) { return show(a); }).join(', ') + ')', function () { return f.apply(self, args); }); }); }
module.exports = { show: show, probe: probe, table: table };
