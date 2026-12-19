import md5 from './md5.js';
import sha1 from './sha1.js';
import parse from './parse.js';
import stringify from './stringify.js';
import validate from './validate.js';
import version from './version.js';
import v1 from './v1.js';
import v3 from './v3.js';
import v4 from './v4.js';
import v5 from './v5.js';
import v6 from './v6.js';
import v7 from './v7.js';
import v1ToV6 from './v1ToV6.js';
import v6ToV1 from './v6ToV1.js';
import { stringToBytes } from './v35.js';
import { updateV1State } from './v1.js';
import { updateV7State } from './v7.js';
import MAX from './max.js';
import NIL from './nil.js';

const hex = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; ++i) {
    s += `${b[i]},`;
  }
  return s;
};

function attempt(f: () => string): string {
  try {
    return f();
  } catch (e) {
    const x = e as Error;
    return `${x.name}: ${x.message}`;
  }
}

const random = (): Uint8Array =>
  Uint8Array.of(0x10, 0x91, 0x56, 0xbe, 0xc4, 0xfb, 0xc1, 0xea, 0x71, 0xb4, 0xef, 0xe1, 0x67, 0x1c, 0x58, 0x36);

export function behaviour(): string[] {
  const out: string[] = [];
  const texts: string[] = ['', 'a', 'abc', 'hello.example.com', 'ünïcödé ✓ 🎉', 'The quick brown fox jumps over the lazy dog, twice over, so that this needs two blocks.'];
  for (const t of texts) {
    out.push(hex(stringToBytes(t)));
    out.push(`md5 ${hex(md5(stringToBytes(t)))}`);
    out.push(`sha1 ${hex(sha1(stringToBytes(t)))}`);
    out.push(`v3 ${v3(t, v3.DNS)}`);
    out.push(`v5 ${v5(t, v5.URL)}`);
  }
  const ids: string[] = [NIL, MAX, 'd9428888-122b-11e1-b85c-61cd3cbb3210', '109156be-c4fb-41ea-b1b4-efe1671c5836', 'A987FBC9-4BED-3078-CF07-9141BA07C9F3', '', 'nope', '{d9428888-122b-11e1-b85c-61cd3cbb3210}', 'd9428888-122b-91e1-b85c-61cd3cbb3210'];
  for (const id of ids) {
    out.push(`${id} ${validate(id)}`);
    out.push(attempt(() => `${version(id)}`));
    out.push(attempt(() => hex(parse(id))));
    out.push(attempt(() => stringify(parse(id))));
    out.push(attempt(() => v1ToV6(id)));
    out.push(attempt(() => v6ToV1(id)));
  }
  out.push(attempt(() => stringify(new Uint8Array(3))));
  out.push(attempt(() => v5('x', 'not a uuid')));
  const at = 1321651200000;
  out.push(v1({ msecs: at, nsecs: 5678, clockseq: 0x1234, node: Uint8Array.of(1, 35, 69, 103, 137, 171), random: random() }));
  out.push(v1({ msecs: at, random: random() }));
  out.push(v4({ random: random() }));
  out.push(v4({ rng: random }));
  out.push(attempt(() => v4({ random: new Uint8Array(4) })));
  out.push(v6({ msecs: at, nsecs: 1, clockseq: 0x2fff, random: random() }));
  out.push(v7({ msecs: at, seq: 0x7fffffff, random: random() }));
  out.push(v7({ msecs: 0x10cb22e79f0f, random: random() }));
  const buf = new Uint8Array(40);
  v1({ msecs: at, random: random() }, buf, 1);
  v4({ random: random() }, buf, 20);
  out.push(hex(buf));
  out.push(attempt(() => hex(v7({ msecs: at, random: random() }, buf, 30))));
  out.push(attempt(() => hex(v5('x', v5.DNS, buf, 24))));
  const s1 = updateV1State({ msecs: 10, nsecs: 9999, clockseq: 7, node: Uint8Array.of(1, 2, 3, 4, 5, 6) }, 10, random());
  out.push(`${s1.msecs} ${s1.nsecs} ${s1.clockseq} ${hex(s1.node as Uint8Array)}`);
  const s7 = updateV7State({ msecs: 10, seq: 0x7fffffff }, 9, random());
  out.push(`${s7.msecs} ${s7.seq}`);
  const s0 = updateV7State({ msecs: 10, seq: -1 }, 10, random());
  out.push(`${s0.msecs} ${s0.seq}`);
  return out;
}

// what is random can only be checked by its form
export function combined(): string[] {
  const out: string[] = [];
  const all: string[] = [];
  for (let i = 0; i < 200; i++) {
    const ids: string[] = [v1(), v4(), v6(), v7()];
    for (const id of ids) {
      out.push(`${validate(id)} ${version(id)}`);
      all.push(id);
    }
  }
  let repeated = 0;
  let last = '';
  for (const id of all) {
    if (id === last) {
      repeated++;
    }
    last = id;
  }
  out.push(`repeated ${repeated}`);
  return out;
}
