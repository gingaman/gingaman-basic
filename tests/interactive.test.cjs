const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const {parse,VM}=require('../src/basic.js');
function setup(s,options={}){let out='';const vm=new VM(parse(s),x=>out+=x,{clear:()=>{out='';},...options});return {vm,out:()=>out};}
function run(s){const t=setup(s);while(t.vm.runSlice()&&!t.vm.waiting);return t;}
test('input suspends without consuming steps; numeric retries preserve state',()=>{
  const {vm,out}=run('10 INPUT "VALUE"; X\n20 PRINT X*2');
  assert.deepEqual(vm.waiting,{name:'X',prompt:'VALUE',line:10});
  const steps=vm.steps;assert.equal(vm.runSlice(500),true);assert.equal(vm.steps,steps);
  for(const bad of ['', '0x10','Infinity','1e999','1+2','NaN','1\n2'])assert.equal(vm.submitInput(bad).ok,false);
  assert.equal(vm.waiting.name,'X');assert.equal(vm.submitInput(' -2.5e1 ').ok,true);
  assert.equal(vm.runSlice(),false);assert.equal(out(),'-50\n');
});
test('string input preserves spaces and empty values; last-line INPUT works',()=>{
  const {vm,out}=run('10 INPUT N$\n20 PRINT "["; N$; "]"\n30 INPUT Z$');
  assert.equal(vm.submitInput(' aRN ').ok,true);vm.runSlice();assert.equal(out(),'[ aRN ]\n');
  assert.equal(vm.done,false);assert.equal(vm.submitInput('').ok,true);assert.equal(vm.done,true);
});
test('STOP cancels pending input; inline IF INPUT supported',()=>{
  const {vm}=run('10 IF 1 THEN INPUT X');
  assert.equal(vm.waiting.line,10);vm.stop();assert.equal(vm.waiting,null);assert.equal(vm.submitInput('7').ok,false);assert.equal(vm.runSlice(),false);
});
test('CLS clears output without resetting variables',()=>assert.equal(run('10 LET X=5\n20 PRINT "OLD"\n30 CLS\n40 PRINT X').out(),'5\n'));
test('nested GOSUB and caller FOR survive subroutine GOTO and RETURN',()=>{
 const s='10 FOR I=1 TO 2\n20 GOSUB 100\n30 NEXT I\n40 END\n100 GOSUB 200\n110 GOTO 130\n120 PRINT "BAD"\n130 RETURN\n200 FOR J=1 TO 2\n210 PRINT I;J\n220 NEXT J\n230 RETURN';
 assert.equal(run(s).out(),'11\n12\n21\n22\n');
});
test('subroutine early RETURN discards callee loops and restores caller',()=>assert.equal(run('10 FOR I=1 TO 2\n20 IF I>0 THEN GOSUB 100\n30 NEXT I\n40 END\n100 FOR J=1 TO 9\n110 PRINT I\n120 RETURN\n130 NEXT J').out(),'1\n2\n'));
test('subroutine errors and recursion cap',()=>{
 assert.throws(()=>run('10 RETURN'),/Line 10: RETURN without GOSUB/);
 assert.throws(()=>run('10 GOSUB 99'),/Unknown line 99/);
 const {vm}=setup('10 GOSUB 10',{maxCallDepth:3});assert.throws(()=>vm.runSlice(),/depth limit/);
});
test('malformed INPUT syntax is rejected',()=>{for(const s of ['10 INPUT','10 INPUT "X" X','10 INPUT X,Y','10 INPUT PRINT'])assert.throws(()=>parse(s));});
test('Cave demo reaches treasure',()=>{
 const {vm,out}=run(fs.readFileSync(path.join(__dirname,'../examples/cave.bas'),'utf8'));
 for(const n of ['2','1','7']){assert.equal(vm.submitInput(n).ok,true);vm.runSlice();}
 assert.equal(vm.done,true);assert.match(out(),/BAT CHASES YOU BACK!.*TREASURE FOUND!/s);
});

test('Cave explains incorrect keys and allows retry without false victory',()=>{
 const {vm,out}=run(fs.readFileSync(path.join(__dirname,'../examples/cave.bas'),'utf8'));
 for(const n of ['1','3']){assert.equal(vm.submitInput(n).ok,true);vm.runSlice();}
 assert.equal(vm.waiting.line,120);assert.match(out(),/THE KEY DOESN'T FIT\./);assert.doesNotMatch(out(),/TREASURE FOUND/);
 assert.equal(vm.submitInput('7').ok,true);vm.runSlice();
 assert.equal(vm.done,true);assert.match(out(),/TREASURE FOUND!/);
});
