import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const url = 'http://localhost:8787/';
const args = ['--yes','wrangler@4','dev','--env','dev','--local','--ip','127.0.0.1','--port','8787'];

export function serverCommand(platform) {
  return platform==='win32'
    ? ['cmd.exe','/d','/c','npx '+args.join(' ')]
    : ['npx',...args];
}

export function startServer() {
  const [command,...parameters]=serverCommand(process.platform);
  return spawn(command, parameters, {
    cwd:fileURLToPath(new URL('.',import.meta.url)),
    stdio:'inherit', env:{...process.env,WRANGLER_SEND_METRICS:'false'}
  });
}

export function browserCommand(platform) {
  return {win32:'explorer.exe',darwin:'open',linux:'xdg-open'}[platform];
}

export function openApp() {
  console.log('MY WAY  '+url);
  const command=browserCommand(process.platform);
  if (!command || process.env.MYWAY_NO_OPEN==='1') return;
  const browser=spawn(command,[url],{stdio:'ignore',windowsHide:true});
  const manual=()=>console.warn('브라우저에서 '+url+' 을 열어 주세요.');
  browser.once('error',manual);
  browser.once('exit',code=>{if(code && process.platform!=='win32')manual()});
  browser.unref();
}
