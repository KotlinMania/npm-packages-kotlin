// Makes the keys that both sides of a comparison use: <folder>/keys.json. They are new in every run and never leave tmp/.
// usage: node keys.cjs <folder>
const c = require('crypto'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = process.argv[2], out = {};
fs.mkdirSync(dir, { recursive: true });
const pem = (k, type, more) => k.export({ type, format: 'pem', ...more });
for (const bits of [1024, 2048, 3072]) {
    const { privateKey, publicKey } = c.generateKeyPairSync('rsa', { modulusLength: bits });
    out[`rsa${bits}`] = { pkcs8: pem(privateKey, 'pkcs8'), pkcs1: pem(privateKey, 'pkcs1'), spki: pem(publicKey, 'spki'), pub1: pem(publicKey, 'pkcs1') };
    if (bits === 2048) Object.assign(out.rsa2048, { locked: pem(privateKey, 'pkcs8', { cipher: 'aes-256-cbc', passphrase: 'a' }), locked1: pem(privateKey, 'pkcs1', { cipher: 'aes-256-cbc', passphrase: 'a' }) });
}
for (const [name, namedCurve] of [['p256', 'P-256'], ['p384', 'P-384']]) {
    const { privateKey, publicKey } = c.generateKeyPairSync('ec', { namedCurve });
    out[name] = { pkcs8: pem(privateKey, 'pkcs8'), sec1: pem(privateKey, 'sec1'), spki: pem(publicKey, 'spki') };
}
const ed = c.generateKeyPairSync('ed25519');
out.ed25519 = { pkcs8: pem(ed.privateKey, 'pkcs8'), spki: pem(ed.publicKey, 'spki') };
for (const name of ['rsa2048', 'p256']) {
    const at = path.join(dir, `${name}.pem`);
    fs.writeFileSync(at, out[name].pkcs8, { mode: 0o600 });
    out[name].cert = execFileSync('openssl', ['req', '-x509', '-new', '-sha256', '-key', at, '-subj', '/CN=behaviour', '-days', '2'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    fs.unlinkSync(at);
}
// signatures that Node makes over one text, for both sides to check
const text = 'one text, signed by Node', pss = { padding: c.constants.RSA_PKCS1_PSS_PADDING, saltLength: c.constants.RSA_PSS_SALTLEN_DIGEST };
out.text = text; out.signed = {};
for (const bits of [256, 384, 512]) {
    const by = (key, more) => c.createSign(`RSA-SHA${bits}`).update(text).sign({ key, ...more }, 'base64');
    out.signed[`RS${bits}`] = by(out.rsa2048.pkcs8); out.signed[`PS${bits}`] = by(out.rsa2048.pkcs8, pss);
    if (bits !== 512) out.signed[`ES${bits}`] = by(out[`p${bits}`].pkcs8);
}
fs.writeFileSync(path.join(dir, 'keys.json'), JSON.stringify(out), { mode: 0o600 });
