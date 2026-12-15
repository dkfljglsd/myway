import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serverCommand, browserCommand, url } from './launcher.mjs';

for (const [os,browser] of [['win32','explorer.exe'],['darwin','open'],['linux','xdg-open']]) {
  test(os+' launches the dev Worker and system browser',()=>{
    const command=serverCommand(os);
    assert.equal(command[0],os==='win32'?'cmd.exe':'npx');
    assert.match(command.join(' '),/npx --yes wrangler@4 dev --env dev --local --ip 127\.0\.0\.1 --port 8787$/);
    assert.equal(browserCommand(os),browser);
    assert.equal(url,'http://localhost:8787/');
  });
}
test('Unix launchers use LF and a portable shell',()=>{
  for(const f of ['MYWAY.sh','MYWAY.command']){
    const text=readFileSync(new URL('../'+f,import.meta.url),'utf8');
    assert(text.startsWith('#!/bin/sh\n'));
    assert(!text.includes('\r'));
  }
});
