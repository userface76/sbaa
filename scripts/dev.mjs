import {spawn} from 'node:child_process';
// Accept common preview flags while using Cloudflare's local runtime.
const args=process.argv.slice(2).filter(x=>x!=='--strictPort').map(x=>x==='--host'?'--ip':x);
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev',...(!args.includes('--ip')?['--ip','0.0.0.0']:[]),...args],{stdio:'inherit',env:process.env});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code||0));
