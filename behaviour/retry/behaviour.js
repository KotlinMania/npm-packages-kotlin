'use strict';
var aid = require('./aid/show'), tick = require('./aid/clock'), retry = require('retry');
aid.table('timeouts', retry.timeouts, [[], [{}], [{ retries: 2, factor: 3 }], [{ minTimeout: 10, maxTimeout: 100 }], [{ minTimeout: 10, maxTimeout: 1 }], [{ retries: 0 }], [{ retries: 0, forever: true }], [{ retries: 5, factor: 0.5 }], [[3, 1, 2]], [{ retries: '3' }], [{ retries: 100, factor: 2 }].slice(0, 1)], retry);
aid.table('createTimeout', retry.createTimeout, [[0, { minTimeout: 1000, maxTimeout: Infinity, factor: 2 }], [3, { minTimeout: 1.5, maxTimeout: 10, factor: 2 }], [3, {}]], retry);
function attempt(name, options, fails) {
  var o = retry.operation(options), seen = [];
  o.attempt(function (n) {
    var e = n <= fails ? new Error('failure ' + (n % 2)) : null; seen.push(n);
    if (o.retry(e)) return;
    print(name + ' -> ' + aid.show([seen, o.attempts(), e ? o.mainError() : null, o.errors().length]));
  });
  print(name + ' took ' + tick(50));
}
attempt('succeeds', { retries: 5 }, 2); attempt('fails', { retries: 3, factor: 1 }, 99); attempt('once', { retries: 0 }, 1); attempt('forever', { retries: 2, forever: true }, 12);
aid.probe('mainError', function () { var o = retry.operation({ retries: 1 }); var none = o.mainError(); ['a', 'b', 'a', 'c', 'b'].forEach(function (m) { o._errors.push(new Error(m)); }); return [none, o.mainError().message]; });
aid.probe('wrap', function () { var calls = [], o = { f: function (a, done) { calls.push(a); done(calls.length < 3 ? new Error('again') : null, 'done ' + a); }, g: 1 }; retry.wrap(o, { retries: 4 }, ['f']); var got; o.f('x', function (e, v) { got = [e, v]; }); tick(); return [calls, got, o.f.options]; });
aid.probe('wrap all', function () { var o = { f: function () {}, g: function () {} }; retry.wrap(o); return Object.keys(o).map(function (k) { return [k, typeof o[k], o[k].options]; }); });
aid.probe('stop', function () { var o = retry.operation({ retries: 3 }), n = 0; o.attempt(function () { n++; if (n === 2) o.stop(); o.retry(new Error('x')); }); tick(); return [n, o.attempts()]; });
