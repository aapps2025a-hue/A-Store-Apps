import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {unpack,maxSize} from "./policy.mjs";

const git=(...args)=>execFileSync("git",args,{maxBuffer:6*1024*1024});
const str=(...args)=>git(...args).toString().trimEnd();
const allowed=/^apps\/[a-z0-9][a-z0-9-]{1,31}\.app$/;
const check=(ok,msg)=>{if(!ok) throw Error(msg);};
const version=n=>n.split(".").map(Number).reduce((s,p)=>s*10000+p,0);

async function review(ref,path) {
  check(allowed.test(path),"Submit apps/<id>.app only.");
  const meta=str("ls-tree",ref,"--",path);
  check(/^100644 blob /.test(meta),"Expected a regular .app file.");
  const name=ref+":"+path;
  check(Number(str("cat-file","-s",name))<=maxSize,"Package exceeds 5 MB.");
  const bytes=git("cat-file","blob",name);
  const {files,manifest:m}=await unpack(bytes);
  check(path==="apps/"+m.id+".app","The filename must match the manifest id.");
  const type=({jpg:"jpeg",ico:"x-icon"})[m.icon.split(".").pop().toLowerCase()]||m.icon.split(".").pop().toLowerCase();
  const icon="data:image/"+type+";base64,"+Buffer.from(files.get(m.icon)).toString("base64");
  return {record:{id:m.id,name:m.name,description:m.description,version:m.version,window:m.window,permissions:m.permissions,
    icon,sha256:createHash("sha256").update(bytes).digest("hex")},bytes};
}

async function pullRequest(){
  const {number,pull_request:pr}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH));
  check(Number.isSafeInteger(number),"Invalid PR number.");
  const base=pr.base.sha, head=pr.head.sha;
  check([base,head].every(x=>/^[a-f0-9]{40}$/.test(x)) && str("rev-parse","HEAD")===base,"Unexpected base commit.");
  // Read the PR objects only. Never check out, import, or execute a submission.
  git("fetch","--no-tags","origin","refs/pull/"+number+"/head");
  check(str("rev-parse","FETCH_HEAD")===head,"The submission changed. Check the latest run.");
  const diff=str("diff","--name-status","--no-renames","-z",base+"..."+head,"--").split("\0");
  check(diff.length===3 && ["A","M"].includes(diff[0]) && allowed.test(diff[1]),"Change only one apps/<id>.app per submission.");
  const path=diff[1], result=await review(head,path);
  if (str("ls-tree",base,"--",path)) {
    const previous=await review(base,path);
    check(version(result.record.version)>version(previous.record.version),"Increase the existing package version.");
  }
  writeFileSync(process.env.RUNNER_TEMP+"/submission.app",result.bytes,{flag:"wx"});
  console.log("Manifest, package contents and policy checks passed.");
}

async function catalog(){
  const commit=str("rev-parse","HEAD"), apps=[];
  for(const path of str("ls-tree","-r","--name-only","-z","HEAD","apps/").split("\0")){
    if (!path || path==="apps/.gitkeep") continue;
    apps.push((await review("HEAD",path)).record);
  }
  writeFileSync(".catalog.json",JSON.stringify({commit,apps})+"\n");
  console.log("Validated",apps.length,"packages.");
}

try {
  if(process.argv[2]==="pr") await pullRequest();
  else if(process.argv[2]==="catalog") await catalog();
  else {
    const {manifest}=await unpack(readFileSync(process.argv[2]));
    console.log("Passed package checks:",manifest.id,manifest.version);
  }
} catch(error) {
  console.error("Review failed:",String(error.message).replace(/[\x00-\x1f]/g," ").slice(0,200));
  process.exitCode=1;
}
