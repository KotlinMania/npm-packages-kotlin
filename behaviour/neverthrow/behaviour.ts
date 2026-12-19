import { ok, err, Result, ResultAsync, okAsync, errAsync, combine } from './index'

const show = (r: Result<string, string>): string => r.match((v: string) => `ok(${v})`, (e: string) => `err(${e})`)
const showAll = (r: Result<string[], string>): string => r.match((v: string[]) => `ok[${v.join('|')}]`, (e: string) => `err(${e})`)

function narrowed(r: Result<string, string>): string {
  if (r.isOk()) {
    return `value ${r.value}`
  }
  return `error ${r.error}`
}

function parse(s: string): Result<string, string> {
  if (s === 'bad') {
    return err('cannot parse')
  }
  return ok(`parsed ${s}`)
}

function fails(s: string): string {
  if (s === 'boom') {
    throw `thrown ${s}`
  }
  return s
}

function unwrapErrOnOk(): string {
  try {
    const good: Result<string, string> = ok('v')
    return good._unsafeUnwrapErr()
  } catch (e) {
    return 'threw on unwrap'
  }
}

export async function behaviour(): Promise<string[]> {
  const out: string[] = []
  const good: Result<string, string> = ok('a')
  const bad: Result<string, string> = err('x')
  out.push(`isOk ${good.isOk()} ${bad.isOk()} isErr ${good.isErr()} ${bad.isErr()}`)
  out.push(show(good.map((v: string) => `${v}!`)))
  out.push(show(bad.map((v: string) => `${v}!`)))
  out.push(show(good.mapErr((e: string) => `${e}?`)))
  out.push(show(bad.mapErr((e: string) => `${e}?`)))
  out.push(show(parse('7').andThen((v: string) => parse(v))))
  out.push(show(parse('bad').andThen((v: string) => parse(v))))
  out.push(show(good.orElse((e: string) => ok(`recovered ${e}`))))
  out.push(show(bad.orElse((e: string) => ok(`recovered ${e}`))))
  out.push(good.unwrapOr('default'))
  out.push(bad.unwrapOr('default'))
  out.push(narrowed(good))
  out.push(narrowed(bad))
  out.push(good._unsafeUnwrap())
  out.push(bad._unsafeUnwrapErr())
  out.push(unwrapErrOnOk())

  let calls = 0
  const counted = (v: string): string => {
    calls = calls + 1
    return v
  }
  good.map(counted)
  bad.map(counted)
  out.push(`called once ${calls === 1}`)

  const settled = await okAsync<string, string>('async a')
  out.push(show(settled))
  out.push(show(await errAsync<string, string>('async x')))
  out.push(show(await okAsync<string, string>('m').map((v: string) => `${v} sync`)))
  out.push(show(await okAsync<string, string>('m').map(async (v: string) => `${v} async`)))
  out.push(show(await errAsync<string, string>('m').map((v: string) => `${v} sync`)))
  out.push(show(await errAsync<string, string>('m').mapErr(async (e: string) => `${e} mapped`)))
  out.push(show(await okAsync<string, string>('c').andThen((v: string) => parse(v))))
  out.push(show(await okAsync<string, string>('c').andThen((v: string) => okAsync<string, string>(`${v} again`))))
  out.push(show(await errAsync<string, string>('c').andThen((v: string) => parse(v))))
  out.push(show(await errAsync<string, string>('c').orElse((e: string) => parse(e))))
  out.push(await okAsync<string, string>('v').unwrapOr('default'))
  out.push(await errAsync<string, string>('v').unwrapOr('default'))
  out.push(await errAsync<string, string>('v').match((v: string) => `ok ${v}`, (e: string) => `err ${e}`))
  out.push(show(await good.asyncAndThen((v: string) => okAsync<string, string>(`${v} then`))))
  out.push(show(await bad.asyncAndThen((v: string) => okAsync<string, string>(`${v} then`))))
  out.push(show(await good.asyncMap(async (v: string) => `${v} mapped`)))

  const rejected = Promise.resolve('p').then((v: string) => fails('boom'))
  out.push(show(await ResultAsync.fromPromise(rejected, (_e) => 'handled')))
  out.push(show(await ResultAsync.fromPromise(Promise.resolve('p'), (_e) => 'handled')))

  const several: Result<string, string>[] = [ok('1'), ok('2'), ok('3')]
  const broken: Result<string, string>[] = [ok('1'), err('first'), err('second')]
  out.push(showAll(all(several)))
  out.push(showAll(all(broken)))
  return out
}

const all = (list: Result<string, string>[]): Result<string[], string> =>
  list.reduce(
    (acc: Result<string[], string>, r: Result<string, string>) => acc.andThen((vs: string[]) => r.map((v: string) => vs.concat(v))),
    ok([]) as Result<string[], string>,
  )

// `combine` takes and gives `unknown` values, so these lists hold them
const showUnknown = (r: Result<unknown[], unknown>): string =>
  r.match((v: unknown[]) => `ok ${v.map((x: unknown) => x as string).join('|')}`, (e: unknown) => `err ${e as string}`)

export async function combined(): Promise<string[]> {
  const out: string[] = []
  const list: ResultAsync<unknown, unknown>[] = [okAsync<unknown, unknown>('1'), okAsync<unknown, unknown>('2')]
  out.push(showUnknown(await combine(list)))
  const broken: ResultAsync<unknown, unknown>[] = [okAsync<unknown, unknown>('1'), errAsync<unknown, unknown>('first'), errAsync<unknown, unknown>('second')]
  out.push(showUnknown(await combine(broken)))
  const now: Result<unknown, unknown>[] = [ok<unknown, unknown>('s1'), ok<unknown, unknown>('s2')]
  out.push(showUnknown(combine(now)))
  const bad: Result<unknown, unknown>[] = [ok<unknown, unknown>('s1'), err<unknown, unknown>('e1'), err<unknown, unknown>('e2')]
  out.push(showUnknown(combine(bad)))
  return out
}
