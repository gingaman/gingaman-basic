const {test}=require('node:test');const assert=require('node:assert/strict');const {parse,VM}=require('../src/basic.js');
function run(source,options){let out='';const vm=new VM(parse(source),s=>out+=s,options);while(vm.runSlice(20));return out;}
test('line ordering, case insensitivity and arithmetic',()=>assert.equal(run('30 print x\n10 let X = 2+3*4\n20 rem hi'),'14\n'));
test('strings and escaping',()=>assert.equal(run('10 LET X$ = "A""B"\n20 PRINT X$+"C"'),'A"BC\n'));
test('IF and GOTO',()=>assert.equal(run('10 LET X = 3\n20 PRINT X\n30 LET X = X-1\n40 IF X>0 THEN 20\n50 END'),'3\n2\n1\n'));
test('false IF and inline LET',()=>assert.equal(run('10 IF 0 THEN GOTO 999\n20 IF 1 THEN LET X=7\n30 PRINT X'),'7\n'));
test('nested loops',()=>assert.equal(run('10 FOR I=1 TO 2\n20 FOR J=1 TO 2\n30 PRINT I;J\n40 NEXT J\n50 NEXT I'),'11\n12\n21\n22\n'));
test('negative step and zero iteration',()=>assert.equal(run('10 FOR X=3 TO 1 STEP -1\n20 PRINT X\n30 NEXT\n40 FOR Y=5 TO 1\n50 PRINT "BAD"\n60 NEXT\n70 END'),'3\n2\n1\n'));
test('precedence and right associative exponentiation',()=>assert.equal(run('10 PRINT -2^2; ","; 2^3^2'),' -4,512\n'.trimStart()));
test('PRINT separators and empty PRINT',()=>assert.equal(run('10 PRINT "A";\n20 PRINT "B", "C"\n30 PRINT'),'AB\tC\n\n'));
test('uninitialised variables',()=>assert.equal(run('10 PRINT X; X$'),'0\n'));
test('invalid programs report errors',()=>{assert.throws(()=>parse('10 LET X=1\n10 END'),/Duplicate/);assert.throws(()=>parse('10 NEXT I'),/without FOR/);assert.throws(()=>run('10 GOTO 99'),/Unknown line/);assert.throws(()=>run('10 PRINT 1/0'),/Division by zero/);assert.throws(()=>run('10 LET X$=2'),/Type mismatch/);});
test('instruction cap',()=>assert.throws(()=>run('10 GOTO 10',{maxSteps:12}),/Instruction limit/));
test('cooperative stop',()=>{const vm=new VM(parse('10 GOTO 10'));assert.equal(vm.runSlice(3),true);vm.stop();assert.equal(vm.runSlice(),false);});
test('jump out of loop discards loop frame',()=>assert.equal(run('10 FOR I=1 TO 3\n20 GOTO 50\n30 NEXT I\n50 PRINT I'),'1\n'));
