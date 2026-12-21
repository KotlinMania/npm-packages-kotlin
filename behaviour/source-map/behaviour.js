'use strict';
var aid = require('./aid/show'), sm = require('source-map');
function make(root) {
  var g = new sm.SourceMapGenerator({ file: 'out.js', sourceRoot: root });
  g.addMapping({ generated: { line: 1, column: 0 }, original: { line: 1, column: 0 }, source: 'a.js' });
  g.addMapping({ generated: { line: 1, column: 10 }, original: { line: 1, column: 5 }, source: 'a.js', name: 'foo' });
  g.addMapping({ generated: { line: 3, column: 2 }, original: { line: 40, column: 1000 }, source: 'dir/b.js', name: 'bar' });
  g.addMapping({ generated: { line: 2, column: 4 } });
  g.addMapping({ generated: { line: 3, column: 2 }, original: { line: 40, column: 1000 }, source: 'dir/b.js', name: 'bar' });
  g.setSourceContent('a.js', 'var foo;\n'); return g;
}
[undefined, '', '/root', 'http://example.com/www'].forEach(function (root) {
  aid.probe('generate ' + root, function () { return make(root).toString(); });
  aid.probe('consume ' + root, function () {
    var c = new sm.SourceMapConsumer(make(root).toString()), all = [];
    c.eachMapping(function (m) { all.push(m); }); c.eachMapping(function (m) { all.push(m.source + m.originalLine); }, null, sm.SourceMapConsumer.ORIGINAL_ORDER);
    return [all, c.sources, c.hasContentsOfAllSources(), c.sourceContentFor('a.js'), c.sourceContentFor('none', true), [[1, 0], [1, 7], [1, 10], [1, 99], [2, 4], [3, 0], [3, 2], [9, 9]].map(function (p) { return [c.originalPositionFor({ line: p[0], column: p[1] }), c.originalPositionFor({ line: p[0], column: p[1], bias: sm.SourceMapConsumer.LEAST_UPPER_BOUND })]; }), c.sources.map(function (s) { return [c.generatedPositionFor({ source: s, line: 1, column: 5 }), c.allGeneratedPositionsFor({ source: s, line: 40 })]; })];
  });
});
aid.probe('missing content', function () { return new sm.SourceMapConsumer(make().toString()).sourceContentFor('none'); });
aid.probe('bad position', function () { return new sm.SourceMapConsumer(make().toString()).originalPositionFor({ line: 0, column: 0 }); });
aid.probe('bad mapping', function () { make().addMapping({ generated: { line: 1, column: -1 } }); });
aid.probe('bad mapping 2', function () { make().addMapping({ generated: { line: 1, column: 1 }, original: { line: 1, column: 1 } }); });
aid.probe('bad map', function () { return new sm.SourceMapConsumer({ version: 2, sources: [], names: [], mappings: '' }); });
aid.probe('no fields', function () { return new sm.SourceMapConsumer('{"version":3}'); });
aid.probe('bad digits', function () { var c = new sm.SourceMapConsumer({ version: 3, sources: ['x'], names: [], mappings: 'AA!A' }); c.eachMapping(function () {}); });
aid.probe('prefix', function () { return new sm.SourceMapConsumer(")]}'\n" + make().toString()).sources; });
aid.probe('indexed', function () {
  var c = new sm.SourceMapConsumer({ version: 3, file: 'all.js', sections: [{ offset: { line: 0, column: 0 }, map: make().toJSON() }, { offset: { line: 10, column: 5 }, map: make('/r').toJSON() }] }), all = [];
  c.eachMapping(function (m) { all.push([m.generatedLine, m.generatedColumn, m.source, m.name]); });
  return [all, c.sources, c.originalPositionFor({ line: 11, column: 16 }), c.generatedPositionFor({ source: '/r/a.js', line: 1, column: 5 }), c.sourceContentFor('a.js')];
});
aid.probe('from and apply', function () {
  var one = make(), two = new sm.SourceMapGenerator({ file: 'min.js' });
  two.addMapping({ generated: { line: 1, column: 3 }, original: { line: 1, column: 10 }, source: 'out.js' }); two.applySourceMap(new sm.SourceMapConsumer(one.toString()));
  return [two.toJSON(), sm.SourceMapGenerator.fromSourceMap(new sm.SourceMapConsumer(one.toString())).toString() === one.toString()];
});
aid.probe('nodes', function () {
  var N = sm.SourceNode, n = new N(1, 0, 'a.js', ['var ', new N(1, 4, 'a.js', 'x', 'x'), ' = 1;\n', new N(null, null, null, 'plain\r\nline'), new N(2, 3, 'b.js', ['f(', [], ')'])]);
  n.setSourceContent('a.js', 'A'); n.prepend('/* */'); n.add(['!', new N(3, 1, 'c.js', '?')]);
  var out = n.toStringWithSourceMap({ file: 'o.js' }), walked = []; n.walk(function (chunk, o) { walked.push([chunk, o.source, o.line, o.column]); }); n.walkSourceContents(function (s, c) { walked.push([s, c]); });
  return [String(n), out.code, out.map.toString(), walked, n.join(',').toString(), n.replaceRight(/\?/, '.').toString(), N.fromStringWithSourceMap(out.code, new sm.SourceMapConsumer(out.map.toString())).toString() === out.code];
});
aid.probe('bad node', function () { return new sm.SourceNode(1, 1, 'a', 5); });
