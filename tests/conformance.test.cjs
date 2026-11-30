const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {parse,VM}=require('../src/basic.js');
function run(s){let output='';const vm=new VM(parse(s),x=>output+=x);while(vm.runSlice());return {output,vm};}
function fixture(name){return fs.readFileSync(path.join(__dirname,'../examples',name),'utf8');}
test('A1-A7 complete user edge case listing',()=>{
  const {output}=run(fixture('edge-cases.bas'));
  assert.equal(output,[
    'A1 ZERO-TRIP FOR','RAN 0 TIMES, I = 1','A2 LIMIT EVALUATED ONCE',
    '1 2 3 | AFTER LOOP I = 4','A3 POWER AND UNARY MINUS','512\t-4\t0.5\t3',
    'A4 FLOATING POINT','0.3\t0.333333333333333\t3.5','1E+20\t1E-20',
    '0.1+0.2 <> 0.3','A5 UNSET VARIABLES','[0] []','A6 NAME SIGNIFICANCE',
    '1 2 5 FIVE','A7 STRING COMPARISON','ORDERING OK','STRING DATA CASE-SENSITIVE',
    'LEXICAL, NOT NUMERIC','DONE',''
  ].join('\n'));
});
test('PRINT formatting leaves stored precision unchanged',()=>{
  const {output,vm}=run('10 LET X=0.1+0.2\n20 PRINT X\n30 PRINT X=0.3\n40 PRINT X-0.3');
  assert.equal(output,'0.3\n0\n5.55111512312578E-17\n');
  assert.equal(vm.vars.get('X'),0.30000000000000004);
});
test('notation thresholds, sign and zero',()=>assert.equal(run('10 PRINT 1E15,1E14,1E-5,1E-6,-1E-6,-0\n20 PRINT 999999999999999.9,0.000009999999999999999').output,'1E+15\t100000000000000\t0.00001\t1E-6\t-1E-6\t0\n1E+15\t0.00001\n'));
test('benchmark checksum and instruction count',()=>{
  const {output,vm}=run(fixture('benchmark.bas'));
  assert.equal(output,'CHECKSUM 5000050000\n');assert.equal(vm.steps,200005);
});
