export const STORAGE_KEY = 'garden-park-v2';
const MAX_RECORDS = 5000;
export function emptyState() {
  return {schema:1,revision:0,settings:{capacity:40,rateCents:800,graceMinutes:10},tickets:[]};
}
function requireValue(condition,message) {if(!condition) throw new Error(message);}
function integer(value,min,max) {return Number.isSafeInteger(value)&&value>=min&&value<=max;}
function text(value,min,max) {return typeof value==='string'&&value.trim().length>=min&&value.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(value);}
function cloneState(state) {
  // Copy the serializable domain fields, including when Vue wraps them in a Proxy.
  return {schema:state.schema,revision:state.revision,
    settings:{capacity:state.settings.capacity,rateCents:state.settings.rateCents,graceMinutes:state.settings.graceMinutes},
    tickets:state.tickets.map(t=>({id:t.id,plate:t.plate,vehicle:t.vehicle,type:t.type,enteredAt:t.enteredAt,leftAt:t.leftAt,amountCents:t.amountCents,rateCents:t.rateCents,graceMinutes:t.graceMinutes}))};
}
export function normalizePlate(value) {
  requireValue(typeof value==='string','Informe uma placa válida.');
  const plate=value.trim().toUpperCase().replace(/[\s-]/g,'');
  requireValue(/^[A-Z]{3}(?:\d{4}|\d[A-Z]\d{2})$/.test(plate),'Use uma placa brasileira como ABC1234 ou ABC1D23.');
  return plate;
}
function validateSettings(settings) {
  requireValue(settings&&integer(settings.capacity,1,500)&&integer(settings.rateCents,1,50000)&&integer(settings.graceMinutes,0,120),'Configuração inválida: capacidade de 1 a 500, tarifa de R$ 0,01 a R$ 500 e tolerância de 0 a 120 minutos.');
}
export function fee(ticket,exitAt) {
  requireValue(integer(ticket.enteredAt,0,Number.MAX_SAFE_INTEGER)&&integer(exitAt,ticket.enteredAt,Number.MAX_SAFE_INTEGER),'Horário de saída anterior à entrada. Confira o relógio do dispositivo.');
  requireValue(integer(ticket.rateCents,1,50000)&&integer(ticket.graceMinutes,0,120),'Tarifa do registro inválida.');
  const duration=exitAt-ticket.enteredAt;
  const hours=duration<=ticket.graceMinutes*60000 ? 0 : Math.ceil(duration/3600000);
  const total=hours*ticket.rateCents;
  requireValue(Number.isSafeInteger(total),'Período fora do limite de cálculo.');
  return total;
}
export function validateState(state,now=Date.now()) {
  requireValue(state&&state.schema===1&&integer(state.revision,0,Number.MAX_SAFE_INTEGER),'Arquivo de dados incompatível.');
  validateSettings(state.settings);
  requireValue(Array.isArray(state.tickets)&&state.tickets.length<=MAX_RECORDS,'O arquivo deve conter até 5.000 registros.');
  const ids=new Set(),activePlates=new Set();
  for(const t of state.tickets) {
    requireValue(t&&typeof t.id==='string'&&/^[0-9a-f-]{36}$/i.test(t.id)&&!ids.has(t.id),'Identificador inválido ou repetido.');
    ids.add(t.id);
    requireValue(normalizePlate(t.plate)===t.plate&&text(t.vehicle,2,80)&&['car','motorcycle'].includes(t.type),'Registro de veículo inválido.');
    requireValue(integer(t.enteredAt,0,now+300000)&&integer(t.rateCents,1,50000)&&integer(t.graceMinutes,0,120),'Data ou tarifa do registro inválida.');
    if(t.leftAt===null) {
      requireValue(t.amountCents===null&&!activePlates.has(t.plate),'Veículo ativo repetido ou valor inválido.');
      activePlates.add(t.plate);
    } else {
      requireValue(integer(t.leftAt,t.enteredAt,now+300000)&&t.amountCents===fee(t,t.leftAt),'Saída ou valor do histórico inválido.');
    }
  }
  requireValue(activePlates.size<=state.settings.capacity,'Há mais veículos ativos do que vagas configuradas.');
  return state;
}
export function enter(state,input,now=Date.now(),id=crypto.randomUUID()) {
  validateState(state,now);
  const plate=normalizePlate(input.plate);
  requireValue(text(input.vehicle,2,80),'Informe o modelo do veículo com 2 a 80 caracteres.');
  requireValue(['car','motorcycle'].includes(input.type),'Tipo de veículo inválido.');
  requireValue(state.tickets.length<MAX_RECORDS,'Limite de 5.000 registros atingido. Exporte um backup antes de iniciar um novo controle.');
  const active=state.tickets.filter(t=>t.leftAt===null);
  requireValue(active.length<state.settings.capacity,'Estacionamento lotado.');
  requireValue(!active.some(t=>t.plate===plate),'Esta placa já está no estacionamento.');
  const next=cloneState(state);
  next.tickets.push({id,plate,vehicle:input.vehicle.trim(),type:input.type,enteredAt:now,leftAt:null,amountCents:null,rateCents:state.settings.rateCents,graceMinutes:state.settings.graceMinutes});
  return validateState(next,now);
}
export function leave(state,id,now=Date.now()) {
  validateState(state,now);
  const next=cloneState(state),ticket=next.tickets.find(t=>t.id===id&&t.leftAt===null);
  requireValue(ticket,'Registro ativo não encontrado. Atualize a tela.');
  ticket.amountCents=fee(ticket,now);ticket.leftAt=now;
  return validateState(next,now);
}
export function configure(state,settings,now=Date.now()) {
  validateSettings(settings);
  return validateState({...cloneState(state),settings:{...settings}},now);
}
export function read(storage,now=Date.now()) {
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null)return emptyState();
  try{return validateState(JSON.parse(raw),now);}catch{throw new Error('Os dados locais não puderam ser lidos. Exporte o arquivo de recuperação antes de substituir ou limpar os registros.');}
}
export function save(storage,next,expectedRevision,now=Date.now()) {
  const current=read(storage,now);
  requireValue(current.revision===expectedRevision,'Os registros mudaram em outra aba. Atualize a tela antes de continuar.');
  const result=validateState({...cloneState(next),revision:expectedRevision+1},now);
  try{storage.setItem(STORAGE_KEY,JSON.stringify(result));}catch{throw new Error('O navegador não conseguiu salvar os dados. Nenhuma alteração foi confirmada. Exporte um backup e confira o armazenamento disponível.');}
  return result;
}
export function importData(raw,now=Date.now()) {
  requireValue(typeof raw==='string'&&raw.length<=2000000,'Arquivo muito grande. Limite de 2 MB de texto.');
  try{return validateState(JSON.parse(raw),now);}catch(error){throw new Error(`Importação recusada: ${error.message}`);}
}
export function exportData(state) {return JSON.stringify(validateState(state),null,2);}
