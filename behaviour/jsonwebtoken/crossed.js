// Every token the Rust side made, checked by the original.
const jwt = require('jsonwebtoken'), fs = require('fs'), k = require('./aid/keys.json'), lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n');
for (const l of lines) {
  const [alg, t] = JSON.parse(l), keys = alg[0] === 'H' ? ['secret', Buffer.from([1, 2, 255]), 'object'] : alg[0] === 'E' ? [k['p' + alg.slice(2)].spki] : [k.rsa2048.spki, k.rsa3072.spki];
  if (!keys.some(key => { try { return jwt.verify(t, key, { algorithms: [alg], clockTimestamp: 1700000000 }); } catch { return false; } })) { console.log(`${alg} ${t}: refused`); process.exit(1); }
}
console.log(`${lines.length} accepted`);
