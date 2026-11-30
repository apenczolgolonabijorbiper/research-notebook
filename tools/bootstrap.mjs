// Download immutable official archives, verify bytes before extraction, verify exhaustive file manifests.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import lock from '../dependencies.lock.json' with {type:'json'};
const hash=b=>createHash('sha256').update(b).digest('hex');
if(Number(process.versions.node.split('.')[0])<24)throw new Error('Node 24 or later required');
execFileSync('git',['--version']);
const vendor=path.resolve('vendor');await fs.mkdir(vendor,{recursive:true});
for(const [name,folder] of [['host','chelm-host'],['harness','golem-harness']]){
  const pin=lock[name],target=path.join(vendor,folder);
  const verify=async root=>{
    const manifestBytes=await fs.readFile(path.join(root,'RELEASE.json'));
    if(hash(manifestBytes)!==pin.manifest_sha256)throw new Error('Release manifest differs from trusted pin');
    const manifest=JSON.parse(manifestBytes);
    if(manifest.version!==pin.version)throw new Error('Installed version differs from lock');
    for(const [rel,expectedHash] of Object.entries(manifest.files)){
      if(typeof rel!=='string'||rel.includes('..')||path.isAbsolute(rel))throw new Error('Unsafe manifest path');
      const data=await fs.readFile(path.join(root,rel));
      if(hash(data)!==expectedHash)throw new Error('Manifest hash differs: '+rel);
    }
  };
  try{await fs.access(target);await verify(target);console.log(folder+': verified');continue;}catch(e){if(e.code!=='ENOENT')throw e;}
  const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'notebook-packages-'));
  try{
    const url=`https://github.com/${pin.repository}/releases/download/${pin.tag}/${pin.archive}`;
    const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error('Package download failed: '+r.status);
    const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length>32*1024*1024||hash(bytes)!==pin.sha256)throw new Error('Archive integrity check failed');
    const zip=path.join(temporary,pin.archive);await fs.writeFile(zip,bytes);
    // Node standard library has no ZIP reader. Both supported OS tools extract only hash-verified vendor bytes.
    if(process.platform==='win32')execFileSync('tar',['-xf',zip,'-C',temporary]);
    else execFileSync('unzip',['-q',zip,'-d',temporary]);
    const extracted=path.join(temporary,folder);await verify(extracted);await fs.rename(extracted,target);
    console.log(folder+': installed verified '+pin.version);
  }finally{await fs.rm(temporary,{recursive:true,force:true});}
}
const result=execFileSync(process.execPath,['vendor/chelm-host/bin/chelm.mjs','verify','--harness',path.resolve('vendor/golem-harness')],{encoding:'utf8'});
console.log(result.trim());
