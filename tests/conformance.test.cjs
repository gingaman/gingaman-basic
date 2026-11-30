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
test('stress-test listing: precedence, loops, GOTO-driven remainders, STOP',()=>{
  const {output,vm}=run(fixture('stress-test.bas'));
  assert.equal(output,[
    '1. PRECEDENCE','14\t20\t1024\t3\t5','CASE: 14','',
    '2. STRINGS AND SEPARATORS','HELLO, GINGA!','LEFT\tRIGHT','NOGAP','',
    '3. NESTED FOR AND STEP','1 ','2 4 ','3 6 9 ','4 8 12 16 ','10 7.5 5 2.5 0 ','',
    '4. PRIMES TO 50','2 3 5 7 11 13 17 19 23 29 31 37 41 43 47 ','COUNT: 15','',
    '5. FIBONACCI BELOW 1000','1 1 2 3 5 8 13 21 34 55 89 144 233 377 610 987 ','',
    '6. COMPARISONS','PASSED 7 OF 7','',
    '7. COLLATZ FROM 27','STEPS: 111\tPEAK: 9232','',
    '8. STOP','ALL TESTS DONE',''
  ].join('\n'));
  assert.equal(vm.done,true);
});
test('runtime errors keep output written before the failing line',()=>{
  let output='';const vm=new VM(parse('10 LET T = 1\n20 PRINT "TEST "; T\n30 PRINT 1 / 0\n40 PRINT "REACHED"'),x=>output+=x);
  assert.throws(()=>{while(vm.runSlice());},/^Error: Line 30: Division by zero$/);
  assert.equal(output,'TEST 1\n');
});
test('runtime error messages name the failing line',()=>{
  for(const [src,re] of [
    ['10 GOTO 999',/^Line 10: Unknown line 999$/],
    ['10 LET A = "X"',/^Line 10: Type mismatch$/],
    ['10 LET A$ = 5',/^Line 10: Type mismatch$/],
    ['10 PRINT "A" + 1',/^Line 10: Numeric value required$/],
    ['10 FOR I = 1 TO 5 STEP 0\n20 NEXT I',/^Line 10: STEP cannot be zero$/],
    ['10 GOTO 10',/^Line 10: Instruction limit reached$/],
  ]) assert.throws(()=>run(src),e=>re.test(e.message),src);
});
test('parse errors reject the whole programme before execution',()=>{
  for(const [src,re] of [
    ['10 PRINTT "HI"',/^Line 10: Unknown statement: PRINTT$/],
    ['10 PRINT "UNTERMINATED',/^Line 10: Unterminated string$/],
    ['10 PRINT (2 + 3',/^Line 10: Expected \)$/],
    ['10 PRINT "A"\n10 PRINT "B"',/^Duplicate line number 10$/],
    ['10 NEXT I',/^Line 10: NEXT without FOR$/],
    ['10 PRINT "OK"\n1700 PRINTT "HI"',/^Line 1700: Unknown statement: PRINTT$/],
  ]) assert.throws(()=>parse(src),e=>re.test(e.message),src);
});
test('FOR/NEXT matching is structural: one FOR with two NEXTs is rejected',()=>{
  assert.throws(()=>parse('10 FOR I = 1 TO 10\n20 IF I = 5 THEN GOTO 50\n30 PRINT I\n40 NEXT I\n50 PRINT "SKIP"\n60 NEXT I'),{message:'Line 60: NEXT without FOR'});
});
test('valid oddities: line order, numeric condition, concatenation',()=>{
  assert.equal(run('20 PRINT "SECOND"\n10 PRINT "FIRST"').output,'FIRST\nSECOND\n');
  assert.equal(run('10 IF 1 THEN PRINT "TRUTHY"').output,'TRUTHY\n');
  assert.equal(run('10 PRINT "A" + "B"').output,'AB\n');
});
test('display rounding at precision and notation boundaries',()=>{
  assert.equal(run('10 PRINT 10 ^ 14, 10 ^ 15\n20 PRINT 10 ^ -4, 10 ^ -5, 10 ^ -6\n30 PRINT -1 / 3, 0 * -1\n40 PRINT 2 ^ 53 + 1').output,
    '100000000000000\t1E+15\n0.0001\t0.00001\t1E-6\n-0.333333333333333\t0\n9.00719925474099E+15\n');
});
