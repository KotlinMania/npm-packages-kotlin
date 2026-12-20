'use strict';
var aid = require('./aid/show'), wrap = require('wordwrap');
var long = new Array(300 + 1).join('a1'), words = 'In every country and in every age the priest has been hostile to liberty. He is always in alliance with the despot, abetting his abuses in return for protection to his own.';
var texts = ['', ' ', 'one', 'You and your whole family are made out of meat.', words, words + '\n\n' + words, 'a  b   c\td', 'line one\nline two\r\nline three', long, 'x ' + long + ' y', 'é ü ☃ 𝒳 end', '\n', 'trailing   ', 12345, null];
[[20], [80], [5], [1], [20, 60], [4, 9], [0, 10], [10, { mode: 'hard' }], [2, 12, { mode: 'hard' }], [{ start: 3, stop: 30, mode: 'soft' }], [{ stop: 7, mode: 'hard' }], [30, 40], []].forEach(function (args) {
  aid.probe('wrap' + aid.show(args), function () { return typeof wrap.apply(null, args); });
  texts.forEach(function (t) { aid.probe('wrap' + aid.show(args) + aid.show(t).slice(0, 30), function () { return wrap.apply(null, args)(t); }); aid.probe('hard' + aid.show(args) + aid.show(t).slice(0, 30), function () { return wrap.hard.apply(null, args)(t); }); });
});
aid.probe('wrap itself', function () { return [wrap.soft === wrap, wrap.hard.length, wrap.length]; });
