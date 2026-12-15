import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const url = 'http://localhost:8787/';
async function ready() {
  try {
    const response = await fetch(url+'myway-local.txt', {
      redirect:'error', signal:AbortSignal.timeout(800)
    });
    return response.ok && await response.text()==='myway-local-v1';
  } catch { return false; }
}
function openApp() {
  console.log('MY WAY  '+url);
  if (process.env.MYWAY_NO_OPEN==='1') return;
  spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).unref();
}
if (await ready()) {
  openApp();
} else {
  console.log('MY WAY를 준비합니다. 실행 중에는 이 창을 열어 두세요. 종료하려면 Ctrl+C를 누르세요.');
  const server=spawn('cmd.exe',['/d','/c','npx --yes wrangler@4 dev --env dev --local --ip 127.0.0.1 --port 8787'],{
    stdio:'inherit', env:{...process.env,WRANGLER_SEND_METRICS:'false'}
  });
  const exited=new Promise(resolve=>server.once('exit',code=>resolve(code??1)));
  while(server.exitCode===null && !server.signalCode){
    if(await ready()){openApp();break}
    await sleep(300);
  }
  process.exitCode=await exited;
}
