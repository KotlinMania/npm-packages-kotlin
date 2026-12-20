'use strict';
var aid = require('./aid/show'), allowed = require('is-retry-allowed');
['ENOTFOUND', 'ENETUNREACH', 'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'UNABLE_TO_GET_ISSUER_CERT', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'HOSTNAME_MISMATCH', '', 'x', undefined, null, 0].forEach(function (c) { aid.table('allowed', allowed, [[{ code: c }], [Object.assign(new Error('e'), { code: c })]]); });
aid.table('allowed', allowed, [[], [undefined], [null], [0], ['ENOTFOUND'], [{}], [[]]]);
