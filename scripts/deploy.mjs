import {spawnSync} from 'node:child_process';
const run=(args)=>{const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{stdio:'inherit',env:process.env});if(r.status!==0)process.exit(r.status||1)};
// Provision configured bindings, then apply bounded schema migrations.
run(['deploy']);
run(['d1','migrations','apply','DB','--remote']);
