import lock from '../dependencies.lock.json' with {type:'json'};
const report=[];
for(const component of ['host','harness']){
  const pin=lock[component];
  try{
    const headers={'accept':'application/vnd.github+json'};if(process.env.GITHUB_TOKEN)headers.authorization='Bearer '+process.env.GITHUB_TOKEN;
    const read=async suffix=>{const r=await fetch(`https://api.github.com/repos/${pin.repository}/${suffix}`,{headers,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('GitHub lookup '+r.status);return r.json();};
    const [head,release]=await Promise.all([read('commits/master'),read('releases/latest')]);
    report.push({component,status:head.sha===(pin.reviewed_head??pin.source_commit)&&release.tag_name===pin.tag?'aligned':'drift',head:head.sha,release:release.tag_name,pinned:pin.tag});
  }catch(e){report.push({component,status:'unknown',error:e.message});}
}
console.log(JSON.stringify(report,null,2));if(report.some(r=>r.status!=='aligned'))process.exitCode=1;
