// Every token the Rust side made, checked by the original.
const jws = require('jws'), fs = require('fs'), k = require('./aid/keys.json'), lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n');
for (const l of lines) {
  const [alg, t] = JSON.parse(l), key = alg[0] === 'H' ? 'secret' : alg[0] === 'E' ? k['p' + alg.slice(2)].spki : k.rsa2048.spki;
  if (!jws.verify(t, alg, key)) { console.log(`${alg} ${t}: refused`); process.exit(1); }
}
console.log(`${lines.length} accepted`);
