// Run from the application root. No network access or filesystem writes.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const files = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(e=>{
  const name=dir ? dir+"/"+e.name : e.name;
  if (e.isSymbolicLink() || e.name.startsWith(".") || ["dist","node_modules","archive"].includes(e.name)) return [];
  return e.isDirectory() ? files(name) : [name];
});
const all=files("src").concat(...["api","scripts","public","supabase"].map(files),
  fs.readdirSync(".").filter(x=>/\.(html|ts|js|mjs|css|json)$/.test(x) && !x.startsWith("package")));
const sources=all.filter(x=>/\.(m?[jt]sx?|css|sql|json|html|webmanifest|svg)$/.test(x) && !x.startsWith("PRATINJAU-"));
const docs=Object.fromEntries(sources.map(f=>[f,fs.readFileSync(f,"utf8")]));
const modules=new Set(sources.filter(x=>/\.m?[jt]sx?$/.test(x)));
const edges=new Map();
const nonliteral=[];
const missing=[];
for (const f of modules) {
  const next=[];
  edges.set(f,next);
  const file=ts.createSourceFile(f,docs[f],ts.ScriptTarget.Latest,true);
  function follow(node) {
    if (!node) return;
    if (!ts.isStringLiteralLike(node)) { nonliteral.push(f);return; }
    const value=node.text.split("?")[0];
    if (!/^(?:\.|@\/)/.test(value)) return;
    const p=value.startsWith("@/")?value.slice(2):path.posix.join(path.posix.dirname(f),value);
    // Node ESM imports use the emitted .js path even when the source is TypeScript.
    const candidates = p.endsWith(".js")
      ? [p.slice(0, -3) + ".ts", p.slice(0, -3) + ".tsx", p]
      : [p, ...[".ts",".tsx",".js",".jsx",".mjs","/index.ts","/index.tsx"].map(s => p + s)];
    const target = candidates.find(x => modules.has(x));
    if (target) next.push(target);
    else if (!fs.existsSync(p)) missing.push([f,p]);
  }
  function walk(n){
    if (ts.isImportDeclaration(n)||ts.isExportDeclaration(n)) follow(n.moduleSpecifier);
    else if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword || n.expression.getText(file)==="require")) follow(n.arguments[0]);
    else if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument)) follow(n.argument.literal);
    ts.forEachChild(n,walk);
  }
  walk(file);
}
const reached=new Set();
function visit(f) {
  if (reached.has(f)) return;
  reached.add(f);
  for (const n of edges.get(f)||[]) visit(n);
}
for(const f of modules) if(f==="src/main.tsx"||!f.startsWith("src/")||f.endsWith(".d.ts"))visit(f);
const outside=[...modules].filter(x=>!reached.has(x));
const refs=term=>sources.filter(f=>docs[f].includes(term));
const outsideRefs=Object.fromEntries(outside.map(f=>[f,refs(path.parse(f).name).filter(x=>x!==f&&!outside.includes(x))]));
const packages=Object.fromEntries(process.argv.slice(2).map(name=>[name,refs(name)]));
const assets=new Set(),dynamic=new Set();
for(const [file,source] of Object.entries(docs)){
  if(outside.includes(file)||file.startsWith("scripts/"))continue;
  for(const match of source.matchAll(/["'\x60(](\/(?:assets|fonts|images)\/[^"'\x60()\r\n?#]+)/g)){
    const url=match[1].trim();
    if(url.includes("$"+"{")) {dynamic.add(url);continue;}
    if(/\.[a-z0-9]{2,6}$/i.test(url))assets.add(url);
  }
}
const missingMedia = [...assets].filter(url => {
  const stat = fs.statSync("public" + decodeURIComponent(url), {throwIfNoEntry: false});
  return !stat?.isFile() || stat.size === 0;
});
const publicFiles = all.filter(file => file.startsWith("public/"));
const emptyFiles = publicFiles.filter(file => fs.statSync(file).size === 0);
const backups=all.filter(f=>f.startsWith("public/")&&path.basename(f).startsWith("[backup]"));
const backupRefs=Object.fromEntries(backups.map(f=>[f,refs(path.basename(f))]));
const bytes=group=>group.reduce((sum,x)=>sum+fs.statSync(x).size,0);
console.log(JSON.stringify({
  modules: modules.size, reachable: reached.size, outside, outsideRefs,
  outsideBytes: bytes(outside), missing, nonliteral, packages, backupRefs,
  publicBytes: bytes(publicFiles), emptyFiles, media: assets.size, missingMedia,
  dynamic: [...dynamic],
}, null, 2));
if (missing.length || missingMedia.length) process.exitCode = 1;
