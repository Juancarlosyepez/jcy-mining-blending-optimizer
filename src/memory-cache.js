// App-owned transient artifact backend for WebLLM 0.2.89. No persistent storage.
// WebLLM first downloads shards in parallel, then consumes them one by one.
// Each ArrayBuffer is released by this cache immediately after consumption.
export class MemoryArtifactCache {
  constructor(scope,fetcher=globalThis.fetch.bind(globalThis)){this.scope=scope;this.fetcher=fetcher;this.items=new Map()}
  async addToCache(url,storetype,signal){
    if(!this.items.has(url)){
      const task=(async()=>{const r=await this.fetcher(url,{signal,cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status+' loading model artifact');return {bytes:await r.arrayBuffer(),headers:r.headers}})();
      this.items.set(url,task);
      task.catch(()=>{if(this.items.get(url)===task)this.items.delete(url)});
    }
    await this.items.get(url);
  }
  async fetchWithCache(url,storetype,signal){
    const ready=this.addToCache(url,storetype,signal),pending=this.items.get(url);
    await ready;
    const {bytes,headers}=await pending;
    if(this.items.get(url)===pending)this.items.delete(url);
    if(storetype?.toLowerCase()==='arraybuffer')return bytes;
    if(storetype?.toLowerCase()==='json')return JSON.parse(new TextDecoder().decode(bytes));
    return new Response(bytes,{headers});
  }
  async hasAllKeys(keys){return keys.every(key=>this.items.has(key))}
  async deleteInCache(url){this.items.delete(url)}
}
