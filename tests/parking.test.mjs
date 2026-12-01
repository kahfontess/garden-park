import test from 'node:test';
import assert from 'node:assert/strict';
import {reactive} from 'vue';
import {configure,emptyState,enter,exportData,fee,importData,leave,normalizePlate,read,save,STORAGE_KEY,validateState} from '../src/parking.mjs';
const NOW=Date.UTC(2025,0,1,12);
const HOUR=3600000;
const input={vehicle:'Hatch de teste',plate:'ABC1D23',type:'car'};
function storage(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
function first(){return enter(emptyState(),input,NOW);}

test('normaliza placas antigas e Mercosul sem aceitar formatos incompletos',()=>{
  assert.equal(normalizePlate(' abc-1234 '),'ABC1234');
  assert.equal(normalizePlate('abc1d23'),'ABC1D23');
  for(const value of ['',null,'AB12345','ABCD123','ABC12D3'])assert.throws(()=>normalizePlate(value));
});
test('registra entrada com tarifa atual e preserva estado anterior',()=>{
  const original=emptyState(),next=enter(original,input,NOW);
  assert.equal(original.tickets.length,0);
  assert.equal(next.tickets[0].rateCents,800);
  assert.equal(next.tickets[0].leftAt,null);
  assert.equal(next.tickets[0].plate,'ABC1D23');
});
test('estado reativo real do Vue permite entrada, configuração, gravação e saída',()=>{
  const disk=storage();
  const wrapped=reactive(emptyState());
  const added=save(disk,enter(wrapped,input,NOW),0,NOW);
  const updated=configure(reactive(added),{...added.settings,rateCents:900},NOW);
  const configured=save(disk,reactive(updated),1,NOW);
  const ended=leave(reactive(configured),configured.tickets[0].id,NOW+HOUR);
  assert.equal(save(disk,ended,2,NOW+HOUR).tickets[0].amountCents,800);
  assert.equal(wrapped.tickets.length,0);
});
test('recusa duplicidade de placa normalizada e pátio lotado',()=>{
  const state=first();
  assert.throws(()=>enter(state,{...input,plate:'abc-1d23'},NOW),/já está/);
  const full=configure(state,{...state.settings,capacity:1},NOW);
  assert.throws(()=>enter(full,{...input,plate:'DEF2G34'},NOW),/lotado/);
});
test('valida nome, tipo e configuração sem alterar o estado original',()=>{
  for(const change of [{vehicle:''},{vehicle:'a\nb'},{type:'truck'}])assert.throws(()=>enter(emptyState(),{...input,...change},NOW));
  for(const change of [{capacity:0},{capacity:1.5},{rateCents:0},{graceMinutes:121}])assert.throws(()=>configure(emptyState(),{...emptyState().settings,...change},NOW));
  const state=first();
  assert.throws(()=>configure(state,{...state.settings,capacity:0},NOW));
  assert.equal(state.settings.capacity,40);
});
test('tolerância inclui o instante exato do limite',()=>{
  const ticket=first().tickets[0];
  assert.equal(fee(ticket,NOW),0);
  assert.equal(fee(ticket,NOW+10*60000),0);
  assert.equal(fee(ticket,NOW+10*60000+1),800);
});
test('cobra hora iniciada sobre o período completo após a tolerância',()=>{
  const ticket=first().tickets[0];
  assert.equal(fee(ticket,NOW+HOUR),800);
  assert.equal(fee(ticket,NOW+HOUR+1),1600);
  assert.equal(fee(ticket,NOW+2*HOUR),1600);
  assert.throws(()=>fee(ticket,NOW-1),/anterior/);
});
test('alterar tarifa afeta somente próximas entradas',()=>{
  const previous=first();
  const updated=configure(previous,{...previous.settings,rateCents:1200},NOW);
  const next=enter(updated,{...input,plate:'DEF2G34'},NOW);
  assert.equal(fee(next.tickets[0],NOW+HOUR),800);
  assert.equal(fee(next.tickets[1],NOW+HOUR),1200);
});
test('saída encerra uma vez e permite nova entrada da mesma placa',()=>{
  const state=first(),id=state.tickets[0].id;
  const closed=leave(state,id,NOW+HOUR);
  assert.equal(closed.tickets[0].amountCents,800);
  assert.equal(state.tickets[0].leftAt,null);
  assert.throws(()=>leave(closed,id,NOW+HOUR),/não encontrado/);
  assert.equal(enter(closed,input,NOW+HOUR+1).tickets.length,2);
});
test('não reduz capacidade abaixo da ocupação',()=>{
  const state=enter(first(),{...input,plate:'DEF2G34'},NOW);
  assert.throws(()=>configure(state,{...state.settings,capacity:1},NOW),/mais veículos/);
});
test('persiste, lê e detecta versão alterada em outra aba',()=>{
  const disk=storage();
  assert.deepEqual(read(disk,NOW),emptyState());
  const stored=save(disk,first(),0,NOW);
  assert.equal(stored.revision,1);
  assert.deepEqual(read(disk,NOW),stored);
  assert.throws(()=>save(disk,first(),0,NOW),/outra aba/);
  assert.equal(read(disk,NOW).revision,1);
});
test('erro de armazenamento não confirma alteração nem destrói a anterior',()=>{
  const disk=storage();
  const initial=save(disk,first(),0,NOW),raw=disk.getItem(STORAGE_KEY);
  disk.setItem=()=>{throw new Error('QuotaExceeded');};
  assert.throws(()=>save(disk,leave(initial,initial.tickets[0].id,NOW+HOUR),1,NOW+HOUR),/não conseguiu salvar/);
  assert.equal(disk.getItem(STORAGE_KEY),raw);
});
test('arquivo corrompido é preservado para recuperação',()=>{
  const disk=storage();disk.setItem(STORAGE_KEY,'not-json');
  assert.throws(()=>read(disk,NOW),/recuperação/);
  assert.equal(disk.getItem(STORAGE_KEY),'not-json');
  assert.throws(()=>save(disk,emptyState(),0,NOW));
});
test('backup válido permite ida e volta sem mudar os registros',()=>{
  const state=first();
  const original=leave(state,state.tickets[0].id,NOW+HOUR);
  assert.deepEqual(importData(exportData(original),NOW+HOUR),original);
});
test('importação rejeita dados inconsistentes antes de qualquer gravação',()=>{
  const state=first();
  const duplicate=structuredClone(state);duplicate.tickets.push({...duplicate.tickets[0]});
  assert.throws(()=>importData(JSON.stringify(duplicate),NOW));
  const modified=leave(state,state.tickets[0].id,NOW+HOUR);modified.tickets[0].amountCents=1;
  assert.throws(()=>validateState(modified,NOW+HOUR),/histórico/);
  assert.throws(()=>importData('{}',NOW));
  assert.throws(()=>importData('x'.repeat(2000001),NOW),/grande/);
  assert.equal(state.tickets[0].leftAt,null);
});
