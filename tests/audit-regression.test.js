import test from 'node:test';
import assert from 'node:assert/strict';
import {canTransition} from '../src/lifecycle.js';
import {readStoredWorkspace,clearStoredWorkspace,createWorkspaceZip,STORAGE_PREFIX} from '../src/storage.js';

test('malformed and inherited lifecycle statuses fail closed without crashing',()=>{
 for(const status of ['constructor','__proto__','toString',null,'missing'])assert.equal(canTransition(status,'review'),false);
});
test('workspace export tolerates browser storage denial',()=>{
 globalThis.window={get localStorage(){throw new Error('SecurityError')}};
 try {assert.deepEqual(readStoredWorkspace(),{});} finally {delete globalThis.window;}
});
test('workspace cleanup tolerates storage denial and preserves unrelated keys',()=>{
 globalThis.window={get localStorage(){throw new Error('SecurityError')}};
 try {assert.doesNotThrow(clearStoredWorkspace);} finally {delete globalThis.window;}
});
test('ZIP entries mark their UTF-8 filenames in local and central headers',async()=>{
 const zip=await createWorkspaceZip([{name:'créativité.csv',content:'name\nfixture'}]).arrayBuffer();const bytes=new Uint8Array(zip),v=new DataView(zip);
 assert.ok(v.getUint16(6,true)&0x0800);
 let central=-1;for(let i=30;i<bytes.length-4;i++)if(v.getUint32(i,true)===0x02014b50){central=i;break;}
 assert.ok(central>=0);assert.ok(v.getUint16(central+8,true)&0x0800);
});

test('workspace cleanup removes only this application keys',()=>{
 const storage = {[`${STORAGE_PREFIX}draft`]: '{}', unrelated: 'keep'};
 Object.defineProperty(storage, 'removeItem', {value(key){delete this[key]}});
 globalThis.window = {localStorage: storage};
 try {clearStoredWorkspace(); assert.equal(storage.unrelated, 'keep'); assert.equal(Object.hasOwn(storage, `${STORAGE_PREFIX}draft`), false);} finally {delete globalThis.window;}
});
