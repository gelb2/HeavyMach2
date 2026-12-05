import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm, lstat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {closeProfile} from './profile-cleanup.mjs';

for (const mode of ['success','launch-failure','close-failure']) {
  test(`profile removed after ${mode}; sibling input retained`, async () => {
    const parent = await mkdtemp(join(tmpdir(),'hm2-cleanup-test-'));
    try {
      const profile = join(parent,'owned-profile'), input = join(parent,'source.txt');
      await mkdir(profile);
      await writeFile(join(profile,'deployment-copy'),'temporary');
      await writeFile(input,'protected');
      let closed = false;
      const context = mode === 'launch-failure' ? undefined : {
        async close() { closed = true; if (mode === 'close-failure') throw new Error('close failed'); }
      };
      if (mode === 'close-failure') await assert.rejects(closeProfile(context,profile), /close failed/);
      else await closeProfile(context,profile);
      assert.equal(closed,mode !== 'launch-failure');
      await assert.rejects(lstat(profile), {code:'ENOENT'});
      assert.equal(await readFile(input,'utf8'),'protected');
    } finally { await rm(parent,{recursive:true,force:true}); }
  });
}
