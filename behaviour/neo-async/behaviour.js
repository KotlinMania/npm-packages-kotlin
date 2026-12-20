'use strict';
var aid = require('./aid/show'), tick = require('./aid/clock');
globalThis.process = { version: 'v22.23.2', nextTick: setImmediate };
var async = require('neo-async');
var order;
function log(v) { order.push(v); }
function delay(v) { return typeof v === 'number' ? 10 * (4 - v % 4) : 5; }
function kinds(want) {
  return {
    map: function (v, k, done) { if (typeof k === 'function') { done = k; } setTimeout(function () { log(v); done(v === 'bad' ? new Error('bad') : null, v + '!'); }, delay(v)); },
    now: function (v, k, done) { if (typeof k === 'function') { done = k; } log(v); done(null, want ? v > 1 : [v]); },
    test: function (v, done) { setTimeout(function () { log(v); done(null, v > 1); }, delay(v)); },
    fails: function (v, done) { log(v); done(v === 2 ? new Error('at two') : null, v); }
  };
}
var each = ['each', 'eachSeries', 'map', 'mapSeries', 'filter', 'filterSeries', 'reject', 'rejectSeries', 'detect', 'detectSeries', 'some', 'someSeries', 'every', 'everySeries', 'sortBy', 'sortBySeries', 'concat', 'concatSeries', 'groupBy', 'groupBySeries', 'mapValues', 'mapValuesSeries', 'pick', 'pickSeries', 'omit', 'omitSeries', 'eachOf', 'eachOfSeries', 'forEach', 'forEachOf'];
var limit = ['eachLimit', 'mapLimit', 'filterLimit', 'rejectLimit', 'detectLimit', 'someLimit', 'everyLimit', 'sortByLimit', 'concatLimit', 'groupByLimit', 'mapValuesLimit', 'pickLimit', 'omitLimit', 'eachOfLimit'];
var lists = [[1, 2, 3], [], { a: 3, b: 1, c: 2 }, [3, 'bad', 1], undefined];
function go(name, f) { order = []; aid.probe(name, function () { var got = []; f(function () { got.push(Array.prototype.slice.call(arguments)); }); var took = tick(2000); return [got, order]; }); }
each.forEach(function (n) { lists.forEach(function (l) { [kinds(false), kinds(true)].forEach(function (k, i) { Object.keys(k).forEach(function (w) { go(n + ' ' + aid.show(l) + ' ' + w + i, function (done) { async[n](l, k[w], done); }); }); }); }); });
limit.forEach(function (n) { lists.forEach(function (l) { [1, 2, 5, 0].forEach(function (c) { var k = kinds(true); Object.keys(k).forEach(function (w) { go(n + ' ' + aid.show(l) + ' ' + c + ' ' + w, function (done) { async[n](l, c, k[w], done); }); }); }); }); });
function task(v, ms, bad) { return function (done) { setTimeout(function () { log(v); done(bad ? new Error(v) : null, v); }, ms); }; }
var tasks = [[task('a', 30), task('b', 10), task('c', 20)], { x: task('x', 5), y: task('y', 1) }, [task('a', 3), task('b', 1, true), task('c', 2)], []];
['parallel', 'series', 'race', 'tryEach'].forEach(function (n) { tasks.forEach(function (t, i) { go(n + ' ' + i, function (done) { async[n](t, done); }); }); });
go('parallelLimit', function (done) { async.parallelLimit(tasks[0], 2, done); });
go('waterfall', function (done) { async.waterfall([function (cb) { cb(null, 1, 2); }, function (a, b, cb) { log([a, b]); setTimeout(function () { cb(null, a + b); }, 1); }, function (c, cb) { cb(null, c * 2, 'end'); }], done); });
go('waterfall fails', function (done) { async.waterfall([function (cb) { cb(new Error('w')); }, function (cb) { log('never'); cb(); }], done); });
go('reduce', function (done) { async.reduce([1, 2, 3], 0, function (m, v, cb) { log(v); cb(null, m + v); }, done); });
go('reduceRight', function (done) { async.reduceRight([1, 2, 3], '', function (m, v, cb) { cb(null, m + v); }, done); });
go('transform', function (done) { async.transform([1, 2, 3], function (acc, v, k, cb) { acc.push(v * 2); cb(); }, done); });
go('auto', function (done) { async.auto({ a: task('a', 5), b: ['a', function (r, cb) { log(aid.show(r)); cb(null, 'b' + r.a); }], c: ['a', 'b', function (r, cb) { cb(null, Object.keys(r)); }] }, done); });
go('auto cycle', function (done) { async.auto({ a: ['b', task('a', 1)], b: ['a', task('b', 1)] }, done); });
go('whilst', function (done) { var i = 0; async.whilst(function () { return i < 3; }, function (cb) { log(i++); setTimeout(cb, 1); }, done); });
go('doUntil', function (done) { var i = 0; async.doUntil(function (cb) { log(i++); cb(null, i); }, function () { return i >= 3; }, done); });
go('times', function (done) { async.times(4, function (i, cb) { cb(null, i * i); }, done); });
go('timesSeries', function (done) { async.timesSeries(3, function (i, cb) { setTimeout(function () { log(i); cb(null, i); }, 3 - i); }, done); });
go('retry', function (done) { var n = 0; async.retry(3, function (cb) { n++; log(n); cb(n < 3 ? new Error('no') : null, n); }, done); });
go('queue', function (done) { var q = async.queue(function (t, cb) { setTimeout(function () { log(t); cb(null, t); }, delay(t)); }, 2); q.drain = function () { done('drained', q.length(), q.idle()); }; q.push([1, 2, 3, 4], function (e, v) { log('did ' + v); }); q.unshift(9); });
go('priorityQueue', function (done) { var q = async.priorityQueue(function (t, cb) { log(t); setTimeout(cb, 1); }, 1); q.drain = done; q.push('low', 5); q.push('high', 1); q.push('mid', 3); });
go('cargo', function (done) { var c = async.cargo(function (ts, cb) { log(ts.slice()); setTimeout(cb, 1); }, 2); c.drain = done; c.push(1); c.push(2); c.push(3); });
go('compose', function (done) { async.compose(function (n, cb) { cb(null, n * 3); }, function (n, cb) { cb(null, n + 1); })(4, done); });
go('memoize', function (done) { var n = 0, f = async.memoize(function (x, cb) { n++; setTimeout(function () { cb(null, x * 2); }, 1); }); f(1, done); f(1, done); setTimeout(function () { f(1, done); log(n); }, 5); });
go('timeout', function (done) { async.timeout(task('slow', 50), 10)(done); });
go('reflect', function (done) { async.parallel(async.reflectAll(tasks[2]), done); });
go('apply', function (done) { async.apply(function (a, b, cb) { cb(null, a + b); }, 1, 2)(done); });
go('nextTick', function (done) { async.setImmediate(done, 1, 2); async.ensureAsync(function (cb) { cb('ensured'); })(done); });
aid.probe('exports', function () { return Object.keys(async); });
