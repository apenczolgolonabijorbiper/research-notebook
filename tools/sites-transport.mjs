// Optional Node preload for Sites dispatch service access. All credentials stay in environment memory.
// node --import ./tools/sites-transport.mjs vendor/chelm-host/bin/chelm.mjs session ...
const original=globalThis.fetch;
const endpoint=process.env.CHELM_SESSION_URL;
if(!endpoint||new URL(endpoint).protocol!=='https:')throw new Error('Sites transport requires an explicit HTTPS session endpoint');
globalThis.fetch=(input,init={})=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  if(url===endpoint&&process.env.NOTEBOOK_SITE_ACCESS_TOKEN){
    const headers=new Headers(init.headers);headers.set('OAI-Sites-Authorization','Bearer '+process.env.NOTEBOOK_SITE_ACCESS_TOKEN);
    return original(input,{...init,headers,redirect:'error'});
  }
  return original(input,init);
};
