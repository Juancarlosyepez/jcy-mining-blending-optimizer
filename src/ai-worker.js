import {createAIExecutor} from './ai-engine.js';
const ai=createAIExecutor('worker',msg=>self.postMessage(msg));
self.onmessage=({data})=>{void ai.run(data)};
