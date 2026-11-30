import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const installed=fs.existsSync('vendor/chelm-host/bin/chelm.mjs')&&fs.existsSync('vendor/golem-harness/RELEASE.json');
const node=Number(process.versions.node.split('.')[0])>=24,git=spawnSync('git',['--version']).status===0;
const runtime=process.env.NOTEBOOK_RUNTIME;
const state={node:process.versions.node,node_supported:node,git,packages_installed:installed,
  runtime:runtime?path.resolve(runtime):null,session_endpoint_configured:!!process.env.CHELM_SESSION_URL,
  agent_token_configured:!!process.env.CHELM_SESSION_TOKEN,browsing:'agent must demonstrate access',
  inference:'external agent; unknown model and usage remain null',temporary_storage:'durable only after acknowledged checkpoint',
  ready:node&&git&&installed};
console.log(JSON.stringify(state,null,2));if(!state.ready)process.exitCode=1;
