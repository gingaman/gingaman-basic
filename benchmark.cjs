const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const os=require('node:os');
const {performance}=require('node:perf_hooks');
const {parse,VM}=require('./src/basic.js');
const program=parse(fs.readFileSync(path.join(__dirname,'examples/benchmark.bas'),'utf8'));
function measure(){let out='';const vm=new VM(program,s=>out+=s);const start=performance.now();while(vm.runSlice(500));const ms=performance.now()-start;assert.equal(out,'CHECKSUM 5000050000\n');assert.equal(vm.steps,200005);return ms;}
measure();
const timings=Array.from({length:5},measure).sort((a,b)=>a-b);
const median=timings[2];
console.log(JSON.stringify({runtime:process.version,platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,scope:'VM execution only; parsing excluded; one warm-up; five measured runs',instructions:200005,checksum:5000050000,medianMs:median,instructionsPerSecond:Math.round(200005/(median/1000)),samplesMs:timings},null,2));
