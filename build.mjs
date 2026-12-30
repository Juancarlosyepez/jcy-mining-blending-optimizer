import {build} from 'esbuild';
import {readFile,readdir,unlink} from 'node:fs/promises';
import path from 'node:path';
const memoryModule=path.resolve('src/memory-cache.js');
const gpuModule=path.resolve('src/gpu-selection.js');
// Narrow, version-pinned integration with the upstream Apache-2.0 runtime.
// Fail the build if upstream anchors change rather than falling back silently.
const memoryBackend={name:'jcy-memory-artifact-backend',setup(b){b.onLoad({filter:/[\\/]@mlc-ai[\\/]web-llm[\\/]lib[\\/]index\.js$/},async a=>{
  let code=await readFile(a.path,'utf8');
  const replace=(from,to)=>{if(code.split(from).length!==2)throw Error('WebLLM memory backend anchor drift: '+from);code=code.replace(from,to)};
  replace('const normalized = cacheType.toLowerCase();','const normalized = cacheType.toLowerCase();\nif (normalized === "memory") return "memory";');
  replace('const cacheType = normalizeCacheType(options.cacheType);','const cacheType = normalizeCacheType(options.cacheType);\nif (cacheType === "memory") return new JCYMemoryArtifactCache(scope);');
  replace('const adapter = yield navigator.gpu.requestAdapter({ powerPreference });','const adapter = yield JCYRuntimeAdapter(navigator.gpu, powerPreference);');
  return {contents:'import {MemoryArtifactCache as JCYMemoryArtifactCache} from '+JSON.stringify(memoryModule)+';\nimport {runtimeAdapter as JCYRuntimeAdapter} from '+JSON.stringify(gpuModule)+';\n'+code,loader:'js',resolveDir:path.dirname(a.path)};
})}};
for(const file of await readdir('dist/assets'))if(/^(app|ai-worker|chunk-[A-Z0-9]+)\.js$/.test(file))await unlink(path.join('dist/assets',file));
await build({entryPoints:{app:'src/app.js','ai-worker':'src/ai-worker.js'},outdir:'dist/assets',bundle:true,format:'esm',target:['es2022'],minify:true,splitting:true,chunkNames:'chunk-[hash]',loader:{'.wasm':'file'},plugins:[memoryBackend,{name:'browser-native-stub',setup(b){b.onResolve({filter:/^(fs|child_process)$/},a=>({path:a.path,namespace:'native-stub'}));b.onLoad({filter:/.*/,namespace:'native-stub'},()=>({contents:'module.exports = new Proxy({}, {get(){throw Error("Native backend unavailable")}});',loader:'js'}))}}]});
