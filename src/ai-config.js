// The 0.5B model uses smaller downloadable weights than the original 1.5B model.
// The FP32 variant also works on compatible WebGPU devices without shader-f16.
export const AI_MODELS={
  high16:"Qwen2.5-3B-Instruct-q4f16_1-MLC",
  high32:"Qwen2.5-3B-Instruct-q4f32_1-MLC",
  precise16:"Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
  precise32:"Qwen2.5-1.5B-Instruct-q4f32_1-MLC",
  fp16:'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
  fp32:'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'
};
export const isQuotaError=e=>/quota|storage.{0,20}(full|exceed)|insufficient.{0,20}(storage|space)|disk.{0,20}full/i.test(String(e?.message??e));
export async function resetJCYModelCache(cacheStorage){
  if(!cacheStorage)throw Error('Cache API unavailable');
  let count=0;
  // Only downloaded Qwen assets dedicated to this importer, never uploaded files,
  // app data, other caches, profiles or user-wide browser storage.
  for(const scope of ['webllm/model','webllm/config','webllm/wasm']){
    const cache=await cacheStorage.open(scope);
    for(const req of await cache.keys()){
      let url=decodeURIComponent(req.url);
      if(/Qwen2(?:\.5)?-(?:0\.5B|1\.5B)-Instruct-q4f(?:16|32)_1/i.test(url)){
        if(await cache.delete(req))count++;
      }
    }
  }
  return count;
}
