// Every signature the Rust side made, checked by Node itself.
const c = require('crypto'), fs = require('fs'), k = require('./aid/keys.json'), lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n');
for (const l of lines) {
  const [a, text, sig] = JSON.parse(l), key = a[0] === 'E' ? { key: k['p' + a.slice(2)].spki, dsaEncoding: 'ieee-p1363' } : a[0] === 'P' ? { key: k.rsa2048.spki, padding: c.constants.RSA_PKCS1_PSS_PADDING, saltLength: c.constants.RSA_PSS_SALTLEN_DIGEST } : k.rsa2048.spki;
  if (!c.createVerify(`RSA-SHA${a.slice(2)}`).update(text).verify(key, sig, 'base64url')) { console.log(`${a} over ${text}: refused`); process.exit(1); }
}
console.log(`${lines.length} accepted`);
