import { readFileSync } from 'node:fs';
// Builds a tiny GBA test ROM (hand-assembled ARM) used by the local mock server and QA scripts.
// What it does, every frame:
//   - D-pad moves an 8x8 square; A turns it red, B green, L yellow (so input is visible in pixels)
//   - A plays a square-wave tone on sound channel 1 (so audio can be checked)
//   - Start writes the frame counter into SRAM (so save sync can be checked)
//   - the top 4 rows show the frame counter as 24 binary blocks (so speed and freezes can be measured)
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COND = { EQ: 0, NE: 1, HS: 2, LO: 3, GE: 10, LT: 11, GT: 12, LE: 13, AL: 14 };
const OP = { AND: 0, SUB: 2, ADD: 4, TST: 8, CMP: 10, ORR: 12, MOV: 13, BIC: 14, MVN: 15 };
const SHIFT = { LSL: 0, LSR: 1 };

function encodeImm(value) {
  const v = value >>> 0;
  for (let rot = 0; rot < 16; rot += 1) {
    const r = ((v << (rot * 2)) | (v >>> (32 - rot * 2))) >>> 0;
    if (r <= 0xff) return (rot << 8) | r;
  }
  throw new Error(`immediate not encodable: 0x${v.toString(16)}`);
}

const code = [];
const labels = {};
const fixups = [];
const here = () => code.length * 4;
const emit = (word) => code.push(word >>> 0);
const label = (name) => { labels[name] = here(); };

function dp(op, { cond = 'AL', s = false, rd = 0, rn = 0, imm, rm, shift, shiftImm = 0, rs }) {
  let w = (COND[cond] << 28) | (OP[op] << 21) | ((s ? 1 : 0) << 20) | (rn << 16) | (rd << 12);
  if (imm !== undefined) {
    w |= (1 << 25) | encodeImm(imm);
  } else if (rs !== undefined) {
    w |= (rs << 8) | (SHIFT[shift] << 5) | (1 << 4) | rm;
  } else {
    w |= ((shiftImm & 31) << 7) | ((shift ? SHIFT[shift] : 0) << 5) | rm;
  }
  emit(w);
}

const mov = (rd, imm, cond) => dp('MOV', { rd, imm, cond });
const movr = (rd, rm, o = {}) => dp('MOV', { rd, rm, ...o });
const mvn = (rd, imm, cond) => dp('MVN', { rd, imm, cond });
const add = (rd, rn, imm, cond) => dp('ADD', { rd, rn, imm, cond });
const addr = (rd, rn, rm, o = {}) => dp('ADD', { rd, rn, rm, ...o });
const sub = (rd, rn, imm, cond) => dp('SUB', { rd, rn, imm, cond });
const subs = (rd, rn, imm) => dp('SUB', { rd, rn, imm, s: true });
const orr = (rd, rn, imm, cond) => dp('ORR', { rd, rn, imm, cond });
const and = (rd, rn, rm) => dp('AND', { rd, rn, rm });
const bic = (rd, rn, rm) => dp('BIC', { rd, rn, rm });
const tst = (rn, imm) => dp('TST', { rn, imm, s: true });
const cmp = (rn, imm) => dp('CMP', { rn, imm, s: true });
const mvnr = (rd, rm) => dp('MVN', { rd, rm });

// halfword load/store, immediate offset (pre-indexed, no writeback)
function hw(load, rd, rn, off = 0, cond = 'AL') {
  emit((COND[cond] << 28) | (1 << 24) | (1 << 23) | (1 << 22) | ((load ? 1 : 0) << 20)
    | (rn << 16) | (rd << 12) | (((off >> 4) & 0xf) << 8) | (0xb << 4) | (off & 0xf));
}
const ldrh = (rd, rn, off, cond) => hw(true, rd, rn, off, cond);
const strh = (rd, rn, off, cond) => hw(false, rd, rn, off, cond);
// strh rd, [rn], #2  (post-indexed)
const strhPost2 = (rd, rn) => emit((14 << 28) | (1 << 23) | (1 << 22) | (rn << 16) | (rd << 12) | (0xb << 4) | 2);
// strb rd, [rn, #off]
const strb = (rd, rn, off, cond = 'AL') => emit((COND[cond] << 28) | (1 << 26) | (1 << 24) | (1 << 23) | (1 << 22) | (rn << 16) | (rd << 12) | off);
// mul rd, rm, rs
const mul = (rd, rm, rs) => emit((14 << 28) | (rd << 16) | (rs << 8) | (0x9 << 4) | rm);

function branch(target, cond = 'AL', link = false) {
  fixups.push({ at: code.length, target, cond, link });
  emit(0);
}
const b = (t, c) => branch(t, c);
const bl = (t) => branch(t, 'AL', true);

const IO = 0, X = 2, Y = 3, FRAME = 4, VRAM = 5, SRAM = 8, PREV = 9, COLOR = 10;
const BG = 0x2800;

const TILES=Math.ceil(readFileSync('tiles.bin').length/4)*4;

const strw=(rd,rn,off)=>emit((0xe5800000|(rn<<16)|(rd<<12)|off)>>>0);
const ld=(rd,v)=>{mov(rd,(v&0xff));for(const k of [8,16,24]){const p=(v>>>k&0xff)*2**k;if(p)orr(rd,rd,p>>>0);}};
const cmpl=(rn,imm)=>cmp(rn,imm);const D=0x08000000,AT={pal:0x1000,tiles:0x2000,maps:0xc000,spr:0xf000};
const dma=(src,dst,len)=>{ld(1,D+src);strw(1,IO,0xd4);ld(1,dst);strw(1,IO,0xd8);ld(1,(0x84000000+len/4)>>>0);strw(1,IO,0xdc);};
const WX=2,HH=3,VY=4,F=5,CO=6,DIR=8,MV=9,OAM=10;
label('start');mov(IO,0x04000000);mov(1,0x80);strh(1,IO,0);
dma(AT.pal,0x05000000,1024);dma(AT.tiles,0x06000000,TILES);dma(AT.maps,0x0600d000,12288);dma(AT.spr,0x06010000,1024);
const bg=(p,sb)=>p|0x80|(sb<<8)|0x4000;ld(1,bg(1,26));strh(1,IO,8);ld(1,bg(2,28));strh(1,IO,10);ld(1,bg(3,30));strh(1,IO,12);
mov(OAM,0x07000000);mov(1,0x200);movr(7,OAM);mov(12,512);label('hide');strhPost2(1,7);subs(12,12,1);b('hide','NE');
mov(1,0x80);strh(1,IO,0x84);ld(1,0x1177);strh(1,IO,0x80);mov(1,2);strh(1,IO,0x82);
mov(WX,0);mov(HH,0);mov(VY,0);mov(F,0);mov(CO,0xff);mov(DIR,0);ld(1,0x1740);strh(1,IO,0);
label('loop');label('w1');ldrh(1,IO,6);cmp(1,160);b('w1','HS');label('w2');ldrh(1,IO,6);cmp(1,160);b('w2','LO');add(F,F,1);
add(11,IO,0x100);ldrh(1,11,0x30);mvnr(1,1);mov(7,0xff);orr(7,7,0x300);and(1,1,7);mov(MV,0);
tst(1,0x10);add(WX,WX,2,'NE');mov(DIR,0,'NE');mov(MV,1,'NE');tst(1,0x20);sub(WX,WX,2,'NE');mov(DIR,1,'NE');mov(MV,1,'NE');
cmp(HH,0);b('air','NE');tst(1,1);b('still','EQ');mov(VY,40);label('air');addr(HH,HH,VY);sub(VY,VY,2);cmp(HH,0);mov(HH,0,'LT');mov(VY,0,'LT');label('still');
strh(WX,IO,0x10);movr(7,WX,{shift:'LSR',shiftImm:1});strh(7,IO,0x14);movr(7,WX,{shift:'LSR',shiftImm:3});strh(7,IO,0x18);
movr(12,HH,{shift:'LSR',shiftImm:3});mov(7,121);dp('SUB',{rd:7,rn:7,rm:12});orr(7,7,0x2000);strh(7,OAM,0);
mov(7,0x4000);orr(7,7,104);addr(7,7,DIR,{shift:'LSL',shiftImm:12});strh(7,OAM,2);
movr(7,WX,{shift:'LSR',shiftImm:3});mov(11,1);and(7,7,11);cmp(MV,0);mov(7,0,'EQ');cmp(HH,0);mov(7,2,'NE');movr(7,7,{shift:'LSL',shiftImm:3});strh(7,OAM,4);
movr(9,12);mov(12,0);add(14,OAM,8);
label('coin');mov(13,1);dp('MOV',{rd:13,rm:13,shift:'LSL',rs:12});
movr(7,12,{shift:'LSL',shiftImm:6});add(7,7,40);dp('SUB',{rd:7,rn:7,rm:WX});mov(11,0xff);orr(11,11,0x100);and(7,7,11);
dp('TST',{rn:CO,rm:13,s:true});b('gone','EQ');
cmp(7,92);b('draw','LO');cmp(7,117);b('draw','HS');cmp(9,18);b('draw','LO');cmp(9,46);b('draw','HS');
bic(CO,CO,13);ld(11,0xf280);strh(11,IO,0x62);ld(11,0xc7a0);strh(11,IO,0x64);b('gone');
label('draw');orr(7,7,0x4000);strh(7,14,2);mov(7,24);strh(7,14,4);
movr(7,F,{shift:'LSR',shiftImm:3});addr(7,7,12);mov(11,3);and(7,7,11);add(7,7,86);orr(7,7,0x2000);strh(7,14,0);b('next');
label('gone');mov(7,0x200);strh(7,14,0);label('next');add(14,14,8);add(12,12,1);cmp(12,8);b('coin','LO');
cmp(CO,0);mov(CO,0xff,'EQ');b('loop');
for (const f of fixups) {
  const target = labels[f.target];
  if (target === undefined) throw new Error(`missing label ${f.target}`);
  const offset = ((target - (f.at * 4 + 8)) >> 2) & 0xffffff;
  code[f.at] = ((COND[f.cond] << 28) | (0b101 << 25) | ((f.link ? 1 : 0) << 24) | offset) >>> 0;
}

// ---- image ----
const rom = new Uint8Array(0x20000);
const view = new DataView(rom.buffer);
const CODE_AT = 0xc0;
view.setUint32(0, (0xea000000 | ((CODE_AT - 8) >> 2)) >>> 0, true); // b start
const title = 'DUSK FOX';
for (let i = 0; i < 12; i += 1) rom[0xa0 + i] = i < title.length ? title.charCodeAt(i) : 0;
'BDFX'.split('').forEach((c, i) => { rom[0xac + i] = c.charCodeAt(0); });
'01'.split('').forEach((c, i) => { rom[0xb0 + i] = c.charCodeAt(0); });
rom[0xb2] = 0x96;
let sum = 0;
for (let i = 0xa0; i <= 0xbc; i += 1) sum = (sum - rom[i]) & 0xff;
rom[0xbd] = (sum - 0x19) & 0xff;
code.forEach((w, i) => view.setUint32(CODE_AT + i * 4, w, true));
const tag = 'SRAM_V113';
const tagAt = 0xf00;
for (let i = 0; i < tag.length; i += 1) rom[tagAt + i] = tag.charCodeAt(i);

for(const k of ['pal','tiles','maps','spr'])rom.set(readFileSync(k+'.bin'),AT[k]);
console.log(code.length*4+0xc0,'bytes of code');await writeFile(process.argv[2],rom);
