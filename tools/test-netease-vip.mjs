import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { hideNewVipTracks } from './fetch-netease.mjs';

async function fixture(t, tracks) {
  const dir = await mkdtemp(path.join(tmpdir(), 'netease-vip-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const catalogFile = path.join(dir, 'music.json');
  const cacheFile = path.join(dir, 'cache.json');
  const songs = Object.fromEntries(tracks.map(({ id, cache }) => [
    id, { playable: true, fee: 8, vip: false, reason: 'ok', title: id, ...cache },
  ]));
  const before = JSON.stringify({ version: 2, updatedAt: 'old', lastSyncAt: 'full', songs });
  await writeFile(catalogFile, JSON.stringify({ tracks }));
  await writeFile(cacheFile, before);
  const read = () => readFile(cacheFile, 'utf8');
  const run = (fetchFn, write = true) =>
    hideNewVipTracks({ catalogFile, cacheFile, fetchFn, batchDelayMs: 0, write });
  return { run, read, before, songs };
}

test('only confirmed new VIPs change, without probing audio or un-hiding other entries', async t => {
  const { run, read, before, songs } = await fixture(t, [
    { id: '1001' }, { id: '1002', cache: { fee: 0 } }, { id: '1003' },
    { id: '1004', localFile: 'local.mp3' }, { id: '1005', cloudOnly: true },
    { id: '1006', excluded: true }, { id: '1007', cache: { playable: false, fee: 1, vip: true } },
    { id: '1008' }, { id: '1009' }, { id: '1010' }, { id: '1011' },
  ]);
  const requests = [];
  const fetchFn = async (url, opts) => {
    requests.push([url, opts.redirect]);
    return Response.json({ code: 200, songs: [
      { id: 1001, fee: 1, name: 'changed' }, { id: '1002', fee: 1 },
      { id: 1003, fee: 4 }, { id: 1004, fee: 1 }, { id: 1007, fee: 0 },
      { id: 1008, fee: true }, { id: 1009, fee: 1 }, { id: 1009, fee: 0 },
      { id: 1010, fee: 8, status: -1, noCopyrightRcmd: {} },
    ] });
  };
  assert.deepEqual(await run(fetchFn, false), ['1001', '1002']);
  assert.equal(await read(), before);
  assert.deepEqual(await run(fetchFn), ['1001', '1002']);
  const expected = ['https://music.163.com/api/song/detail/?ids=[1001,1002,1003,1008,1009,1010,1011]', 'error'];
  assert.deepEqual(requests, [expected, expected]);
  const result = JSON.parse(await read());
  for (const id of ['1001', '1002']) {
    Object.assign(songs[id], { fee: 1, vip: true, playable: false, reason: 'vip',
      checkedAt: result.updatedAt, lastSuccessAt: result.updatedAt, lastError: '' });
  }
  assert.deepEqual(result.songs, songs);
  assert.equal(result.lastSyncAt, 'full');
});

test('errors, missing IDs and ambiguous data leave cache bytes untouched', async t => {
  const { run, read, before } = await fixture(t, [{ id: '1001' }]);
  for (const fetchFn of [
    async () => { throw new Error('timeout'); },
    async () => new Response(null, { status: 404 }),
    async () => new Response('bad JSON'),
    async () => Response.json({ code: 429, songs: [{ id: 1001, fee: 1 }] }),
    async () => Response.json({ code: 200, songs: [] }),
    async () => Response.json({ code: 200, songs: [{ id: 1001, fee: '1' }] }),
    async () => Response.json({ code: 200, songs: [{ id: 1001, fee: 0 }] }),
  ]) {
    assert.deepEqual(await run(fetchFn), []);
    assert.equal(await read(), before);
  }
});

test('a failed batch does not suppress a confirmed change in the next batch', async t => {
  const { run } = await fixture(t, Array.from({ length: 31 }, (_, i) => ({ id: String(i + 1000) })));
  let calls = 0;
  const changed = await run(async () => ++calls === 1
    ? new Response(null, { status: 503 })
    : Response.json({ code: 200, songs: [{ id: 1030, fee: 1 }, { id: 1000, fee: 1 }] }));
  assert.equal(calls, 2);
  assert.deepEqual(changed, ['1030']);
});
