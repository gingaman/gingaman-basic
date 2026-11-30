/* Copyright (c) 2026 Gingaman. SPDX-License-Identifier: AGPL-3.0-only */
/* Gingaman BASIC — parser and cooperative interpreter. No browser dependencies. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GingamanBasic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const fail = m => { throw new Error(m); };
  function tokens(s) {
    const out=[]; let i=0;
    while(i<s.length) {
      if (/\s/.test(s[i])) {i++;continue;}
      const rest=s.slice(i); let m;
      if(s[i]==='"') {
        m=/^"(?:[^"\n]|"")*"/.exec(rest);
        if(!m) fail('Unterminated string');
        out.push({k:'str',v:m[0].slice(1,-1).replace(/""/g,'"')});
      } else if((m=/^(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?/i.exec(rest))) {
        const v=Number(m[0]); if(!Number.isFinite(v)) fail('Invalid number'); out.push({k:'num',v});
      } else if((m=/^[A-Z][A-Z0-9]*\$?/i.exec(rest))) out.push({k:'id',v:m[0].toUpperCase()});
      else if((m=/^(?:<=|>=|<>|[+\-*/^=<>(),;])/.exec(rest))) out.push({k:'op',v:m[0]});
      else fail('Unexpected character '+s[i]);
      i+=m[0].length;
    }
    out.push({k:'eof',v:null}); return out;
  }
  const reserved=new Set('LET PRINT GOTO IF THEN FOR TO STEP NEXT REM END STOP INPUT CLS GOSUB RETURN'.split(' '));
  function statement(s) {
    if(/^REM(?:\s|$)/i.test(s)) return {op:'REM'};
    const a=tokens(s); let i=0;
    const peek=()=>a[i], take=()=>a[i++];
    const is=v=>peek().k!=='str'&&peek().v===v;
    const accept=v=>is(v)?(take(),true):false;
    const expect=v=>{if(!accept(v)) fail('Expected '+v);};
    const variable=()=>{const t=take();if(t.k!=='id'||reserved.has(t.v)) fail('Expected variable');return t.v;};
    function expr(min=0) {
      let t=take(), left;
      if(t.k==='num'||t.k==='str') left={kind:'literal',value:t.v};
      else if(t.k==='op'&&(t.v==='+'||t.v==='-')) left={kind:'unary',op:t.v,arg:expr(4)};
      else if(t.k==='op'&&t.v==='(') {left=expr();expect(')');}
      else if(t.k==='id'&&!reserved.has(t.v)) left={kind:'variable',name:t.v};
      else fail('Expected expression');
      const precedence={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'+':2,'-':2,'*':3,'/':3,'^':4};
      while(peek().k==='op'&&precedence[peek().v]>=min) {
        const op=take().v,p=precedence[op]; left={kind:'binary',op,left,right:expr(p+(op==='^'?0:1))};
      }
      return left;
    }
    function stmt(inIf=false) {
      if(accept('LET')) {const name=variable();expect('=');return {op:'LET',name,value:expr()};}
      if(accept('PRINT')) {
        const parts=[]; let trailing=false;
        while(peek().k!=='eof') {
          parts.push({value:expr(),separator:null}); trailing=false;
          if(is(',')||is(';')) {parts[parts.length-1].separator=take().v;trailing=true;} else break;
        }
        return {op:'PRINT',parts,trailing};
      }
      if(accept('GOTO')) return {op:'GOTO',target:expr()};
      if(accept('GOSUB')) return {op:'GOSUB',target:expr()};
      if(accept('RETURN')) return {op:'RETURN'};
      if(accept('CLS')) return {op:'CLS'};
      if(accept('INPUT')) {
        let prompt='? ';
        if(peek().k==='str') {prompt=take().v;expect(';');}
        return {op:'INPUT',name:variable(),prompt};
      }
      if(accept('IF')) {
        const condition=expr();expect('THEN');
        const action=peek().k==='num'?{op:'GOTO',target:expr()}:stmt(true);
        if(['FOR','NEXT'].includes(action.op)) fail('FOR/NEXT cannot occur inside IF');
        return {op:'IF',condition,action};
      }
      if(accept('FOR')) {
        if(inIf) fail('FOR cannot occur inside IF');
        const name=variable();if(name.endsWith('$')) fail('FOR requires numeric variable');
        expect('=');const start=expr();expect('TO');const end=expr();const step=accept('STEP')?expr():{kind:'literal',value:1};
        return {op:'FOR',name,start,end,step};
      }
      if(accept('NEXT')) return {op:'NEXT',name:peek().k==='eof'?null:variable()};
      if(accept('END')||accept('STOP')) return {op:'END'};
      fail('Unknown statement: '+(peek().v??'(empty)'));
    }
    const result=stmt();if(peek().k!=='eof') fail('Unexpected token '+peek().v);return result;
  }
  function parse(source) {
    const lines=[], seen=new Set();
    for(const [idx,raw] of source.split(/\r?\n/).entries()) {
      if(!raw.trim()) continue;
      const m=/^\s*(\d+)\s+(.+?)\s*$/.exec(raw);
      if(!m) fail('Source line '+(idx+1)+': expected line number and statement');
      const number=Number(m[1]);if(!Number.isSafeInteger(number)||number<=0) fail('Invalid line number '+m[1]);
      if(seen.has(number)) fail('Duplicate line number '+number);seen.add(number);
      try{lines.push({number,...statement(m[2])});}catch(e){fail('Line '+number+': '+e.message);}
    }
    lines.sort((a,b)=>a.number-b.number);
    const stack=[];
    lines.forEach((s,i)=>{
      if(s.op==='FOR') stack.push(i);
      if(s.op==='NEXT') {
        if(!stack.length) fail('Line '+s.number+': NEXT without FOR');
        const j=stack.pop(), f=lines[j];
        if(s.name&&s.name!==f.name) fail('Line '+s.number+': NEXT variable does not match FOR');
        f.next=i;s.forIndex=j;
      }
    });
    if(stack.length) fail('Line '+lines[stack.pop()].number+': FOR without NEXT');
    return {version:2,lines};
  }
  // Presentation only: never round values in the variable store or comparisons.
  function formatNumber(n) {
    const rounded=Number(n.toPrecision(15));
    const abs=Math.abs(rounded);
    // Choose notation after rounding, so values crossing a boundary are consistent.
    return abs!==0&&(abs>=1e15||abs<1e-5)
      ? rounded.toExponential().replace('e','E')
      : String(rounded);
  }
  function numeric(v) {if(typeof v!=='number'||!Number.isFinite(v)) fail('Numeric value required');return v;}
  function evaluate(node, vars) {
    if(node.kind==='literal') return node.value;
    if(node.kind==='variable') return vars.get(node.name)??(node.name.endsWith('$')?'':0);
    if(node.kind==='unary') return numeric(node.op==='-'?-numeric(evaluate(node.arg,vars)):numeric(evaluate(node.arg,vars)));
    const a=evaluate(node.left,vars), b=evaluate(node.right,vars);
    switch(node.op) {
      case '=':case '<>':case '<':case '>':case '<=':case '>=':
        if(typeof a!==typeof b) fail('Type mismatch in comparison');
        return ({'=':()=>a===b,'<>':()=>a!==b,'<':()=>a<b,'>':()=>a>b,'<=':()=>a<=b,'>=':()=>a>=b}[node.op]())?-1:0;
      case '+':if(typeof a==='string'&&typeof b==='string') return a+b;return numeric(numeric(a)+numeric(b));
      case '-':return numeric(numeric(a)-numeric(b));
      case '*':return numeric(numeric(a)*numeric(b));
      case '/':if(numeric(b)===0) fail('Division by zero');return numeric(numeric(a)/b);
      case '^':return numeric(numeric(a)**numeric(b));
      default:fail('Invalid operator');
    }
  }
  class VM {
    constructor(program,write=()=>{},options={}) {
      this.program=program;this.write=write;this.vars=new Map();this.loops=[];this.pc=0;this.steps=0;this.done=false;
      this.waiting=null;this.calls=[];this.clear=options.clear??(()=>{});
      this.maxCallDepth=options.maxCallDepth??256;
      this.limit=options.maxSteps??1000000;this.lineMap=new Map(program.lines.map((s,i)=>[s.number,i]));
    }
    destination(target) {
      if(!Number.isSafeInteger(target)||!this.lineMap.has(target)) fail('Unknown line '+target);
      return this.lineMap.get(target);
    }
    jump(target) {
      const dest=this.destination(target);
      this.loops=this.loops.filter(f=>dest>f.index&&dest<=f.next);this.pc=dest;
    }
    execute(s,index) {
      const val=n=>evaluate(n,this.vars);
      switch(s.op) {
        case 'REM':break;
        case 'END':this.done=true;break;
        case 'LET':{const v=val(s.value);if(s.name.endsWith('$')?typeof v!=='string':typeof v!=='number') fail('Type mismatch');this.vars.set(s.name,v);break;}
        case 'PRINT':{let output='';for(const p of s.parts) {const v=val(p.value);output+=typeof v==='number'?formatNumber(v):v;if(p.separator===',') output+='\t';}this.write(output+(s.trailing?'':'\n'));break;}
        case 'GOTO':this.jump(numeric(val(s.target)));break;
        case 'GOSUB':{
          const dest=this.destination(numeric(val(s.target)));
          if(this.calls.length>=this.maxCallDepth)fail('Subroutine depth limit reached');
          this.calls.push({pc:this.pc,loops:this.loops});this.loops=[];this.pc=dest;break;
        }
        case 'RETURN':{
          const frame=this.calls.pop();if(!frame)fail('RETURN without GOSUB');
          this.pc=frame.pc;this.loops=frame.loops;break;
        }
        case 'CLS':this.clear();break;
        case 'INPUT':this.waiting={name:s.name,prompt:s.prompt,line:this.program.lines[index].number};break;
        case 'IF':if(numeric(val(s.condition))!==0)this.execute(s.action,index);break;
        case 'FOR':{
          const start=numeric(val(s.start)),end=numeric(val(s.end)),step=numeric(val(s.step));if(step===0)fail('STEP cannot be zero');
          this.vars.set(s.name,start);
          if(step>0?start>end:start<end){this.pc=s.next+1;break;}
          this.loops.push({index,next:s.next,name:s.name,end,step});break;
        }
        case 'NEXT':{
          const f=this.loops[this.loops.length-1];if(!f||f.index!==s.forIndex)fail('NEXT without active FOR');
          const v=numeric(numeric(this.vars.get(f.name))+f.step);this.vars.set(f.name,v);
          if(f.step>0?v<=f.end:v>=f.end)this.pc=f.index+1;else this.loops.pop();break;
        }
        default:fail('Unknown instruction '+s.op);
      }
    }
    step() {
      if(this.done)return false;
      if(this.waiting)return true;
      if(this.pc>=this.program.lines.length){this.done=true;return false;}
      const index=this.pc++, s=this.program.lines[index];
      try{if(++this.steps>this.limit)fail('Instruction limit reached');this.execute(s,index);}
      catch(e){this.done=true;fail('Line '+s.number+': '+e.message);}
      if(!this.waiting&&this.pc>=this.program.lines.length)this.done=true;
      return !this.done;
    }
    runSlice(n=500) {for(let i=0;i<n&&!this.done&&!this.waiting;i++)this.step();return !this.done;}
    submitInput(text) {
      if(this.done||!this.waiting)return {ok:false,error:'No input requested'};
      if(typeof text!=='string'||text.length>4096||/[\r\n]/.test(text))return {ok:false,error:'Enter a single line of up to 4096 characters'};
      const name=this.waiting.name;let value=text;
      if(!name.endsWith('$')){
        const raw=text.trim();
        if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?$/i.test(raw)||!Number.isFinite(Number(raw)))return {ok:false,error:'Enter a finite decimal number'};
        value=Number(raw);
      }
      this.vars.set(name,value);this.waiting=null;
      if(this.pc>=this.program.lines.length)this.done=true;
      return {ok:true};
    }
    stop(){this.waiting=null;this.done=true;}
  }
  return {parse,VM};
});
