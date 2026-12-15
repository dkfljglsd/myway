import { setTimeout as sleep } from 'node:timers/promises';
import { url, openApp, startServer } from './launcher.mjs';

async function ready() {
  try {
    const response = await fetch(url+'myway-local.txt', {
      redirect:'error', signal:AbortSignal.timeout(800)
    });
    return response.ok && await response.text()==='myway-local-v1';
  } catch { return false; }
}

if (await ready()) {
  openApp();
} else {
  console.log('MY WAY를 준비합니다. 실행 중에는 이 창을 열어 두세요. 종료하려면 Ctrl+C를 누르세요.');
  const server=startServer();
  const exited=new Promise(resolve=>{
    server.once('error',error=>{
      console.error('서버 실행 실패 ('+error.code+'). Node.js와 npm 설치를 확인해 주세요.');
      resolve(1);
    });
    server.once('exit',code=>resolve(code??1));
  });
  while(server.pid && server.exitCode===null && !server.signalCode){
    if(await ready()){openApp();break}
    await sleep(300);
  }
  process.exitCode=await exited;
}
