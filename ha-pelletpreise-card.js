/* Pelletpreise Card 1.1.0 - Eurostat energy-wood index + HA price */
const EUROSTAT_URL = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&lang=EN&freq=M&unit=I25&coicop18=CP04542&geo=DE&sinceTimePeriod=2015-01';
const eurostatCache = { data: null, at: 0, promise: null };
const CACHE_MS = 86400000;

function parseEurostat(json) {
  const choice = {freq:'M', unit:'I25', coicop18:'CP04542', geo:'DE'};
  if (json?.version !== '2.0' || !Array.isArray(json.id) || !Array.isArray(json.size) || !json.dimension || !json.value || json.id.length !== json.size.length) throw Error('Ungueltiges Eurostat-Format');
  const selected = {};
  for (const [dim, code] of Object.entries(choice)) {
    const index = json.id.indexOf(dim);
    const pos = json.dimension[dim]?.category?.index?.[code];
    if (index < 0 || !Number.isInteger(pos) || pos < 0 || pos >= json.size[index]) throw Error(`Eurostat-Kategorie fehlt: ${dim}=${code}`);
    selected[dim] = pos;
  }
  const months = json.dimension.time?.category?.index;
  if (!months || !json.id.includes('time')) throw Error('Eurostat-Zeitdimension fehlt');
  const rows = [];
  for (const [month, t] of Object.entries(months)) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) continue;
    let flat = 0;
    for (let i=0; i<json.id.length; i++) {
      const dim = json.id[i], p = dim === 'time' ? t : selected[dim];
      if (!Number.isInteger(p) || p < 0 || p >= json.size[i]) throw Error(`Eurostat-Dimension nicht eindeutig: ${dim}`);
      flat = flat * json.size[i] + p;
    }
    const v = json.value[String(flat)];
    if (typeof v === 'number' && Number.isFinite(v)) rows.push({time: Date.parse(month+'-01T00:00:00Z'), value:v});
  }
  rows.sort((a,b)=>a.time-b.time);
  if (!rows.length) throw Error('Keine Eurostat-Indexwerte vorhanden');
  return rows;
}
async function fetchEurostat() {
  if (eurostatCache.data && Date.now()-eurostatCache.at < CACHE_MS) return eurostatCache.data;
  if (eurostatCache.promise) return eurostatCache.promise;
  eurostatCache.promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), 15000);
    try {
      const response = await fetch(EUROSTAT_URL, {signal:controller.signal});
      if (!response.ok) throw Error(`Eurostat HTTP ${response.status}`);
      const data = parseEurostat(await response.json());
      eurostatCache.data = data; eurostatCache.at = Date.now();
      return data;
    } catch(e) {
      if (eurostatCache.data) return eurostatCache.data;
      throw e;
    } finally { clearTimeout(timer); eurostatCache.promise = null; }
  })();
  return eurostatCache.promise;
}
function detectPelletSensors(hass) {
  const ids = Object.keys(hass?.states || {});
  const candidates = ids.filter(id => id.startsWith('sensor.') && id.includes('pelletpreise') && /(lose_ware|lose_tonne)$/.test(id) && Number.isFinite(Number(hass.states[id].state)) && hass.states[id].state !== '');
  const entity = candidates.find(id=>id==='sensor.pelletpreise_deutschland_lose_ware') || candidates.find(id=>id.includes('deutschland')) || candidates[0] || '';
  const prefix = entity.replace(/(lose_ware|lose_tonne)$/,'');
  const find = suffixes => suffixes.map(s=>prefix+s).find(id=>ids.includes(id)) || '';
  return {entity, low:find(['lose_ware_tiefstwert_3_jahre','lose_ware_tiefstpreis_beobachtet']), high:find(['lose_ware_hochstwert_3_jahre','lose_ware_hochstpreis_beobachtet']), trend:find(['lose_ware_anderung_zur_vorwoche','lose_ware_aenderung_zur_vorwoche'])};
}
class PelletpreiseCard extends HTMLElement {
  constructor(){ super(); this.amount=6; this.mode='market'; this.period=3; this.market=[]; this.own=[]; this._built=false; this._request=0; }
  setConfig(config){
    if (!config || typeof config !== 'object') throw Error('Ungueltige Konfiguration');
    this.userConfig={...config};
    this.config={title:'Pelletpreis-Analyse',entity:'',low:'',high:'',trend:'',subtitle:'',...config};
    if (!this._built) this.build();
    if (this._hass) this.hass=this._hass;
  }
  static getStubConfig(hass){return {title:'Pelletpreis-Analyse',...detectPelletSensors(hass)};}
  static getConfigForm(){return {schema:[{name:'title',selector:{text:{}}},...['entity','low','high','trend'].map(name=>({name,selector:{entity:{domain:'sensor'}}}))],computeLabel:s=>({title:'Kartentitel',entity:'Hauptpreis',low:'Tiefstpreis',high:'Hoechstpreis',trend:'Wochentrend'})[s.name]||s.name};}
  getCardSize(){return 4;}
  set hass(hass){
    this._hass=hass; if (!this.config) return;
    const found=detectPelletSensors(hass);
    for (const key of ['entity','low','high','trend']) if (!this.userConfig[key]) this.config[key]=found[key];
    this.render();
    if (this.mode==='market' && !this.market.length) this.loadMarket();
    if (this.mode==='own' && this._historyEntity!==this.config.entity) this.loadOwn();
  }
  build(){
    if(this._built)return; this._built=true; this.attachShadow({mode:'open'});
    this.shadowRoot.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color)}ha-card{overflow:hidden;border-radius:16px}
      .head{background:linear-gradient(115deg,#173c36,#203d57);color:white;padding:17px 19px}
      .eyebrow{font-size:11px;letter-spacing:1px;opacity:.85}.title{font-size:17px;font-weight:750;margin:7px 0}
      .price{font-size:clamp(27px,5vw,36px);font-weight:800}.badge{font-size:12px;background:#ffffff25;border-radius:8px;padding:5px 8px;margin-left:8px}
      .meta{font-size:11px;opacity:.85;margin-top:8px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .body{padding:15px 19px}.top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}
      .muted{font-size:11px;color:var(--secondary-text-color)}.total{font-size:21px;font-weight:750;margin-top:4px}
      .controls{display:flex;gap:8px;flex-wrap:wrap}.controls label{display:grid;gap:4px;font-size:11px}
      select,input{background:var(--secondary-background-color,#26374b);color:var(--primary-text-color);border:1px solid var(--divider-color,#60738b);border-radius:8px;padding:7px;font-size:12px;max-width:100%}
      input{width:65px}select{min-width:100px}.signal{font-size:12px;font-weight:700;margin-top:13px}.range{font-size:11px;margin-top:8px;color:var(--secondary-text-color)}
      .charthead{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;margin-top:17px}.charthead strong{font-size:13px}
      svg{width:100%;height:148px;display:block;margin-top:6px}.grid{stroke:var(--divider-color,#60738b);stroke-width:.7}.line{fill:none;stroke:#2bb88b;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
      .foot{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:10px;color:var(--secondary-text-color);margin-top:7px}
    </style><ha-card><div class="head"><div class="eyebrow">🌲 PELLETPREISE</div><div class="title" id="title"></div><span class="price" id="price">–</span><span class="badge" id="trend" hidden></span><div class="meta"><span id="subtitle"></span><span id="stamp"></span></div></div>
    <div class="body"><div class="top"><div><div class="muted">Gesamtpreis (Richtwert)</div><div class="total" id="total">–</div></div><div class="controls"><label>Menge (t)<input id="amount" type="number" min="1" max="20" step="0.5" value="6"></label></div></div>
    <div class="muted" id="amountnote"></div><div class="signal" id="signal"></div><div class="range" id="range"></div>
    <div class="charthead"><strong id="charttitle">Energieholz-Preisindex</strong><div class="controls"><label>Quelle<select id="mode"><option value="market">Eurostat</option><option value="own">Eigene Historie</option></select></label><label>Zeitraum<select id="period"><option value="1">1 Jahr</option><option value="3" selected>3 Jahre</option><option value="5">5 Jahre</option><option value="10">10 Jahre</option></select></label></div></div>
    <svg id="chart" viewBox="0 0 340 150" role="img" aria-label="Historischer Preisverlauf"></svg><div class="muted" id="status" aria-live="polite">Lade Diagramm …</div>
    <div class="foot"><span id="source">Quelle: Eurostat · Index 2025 = 100</span><span id="perkg"></span></div></div></ha-card>`;
    const $=id=>this.shadowRoot.getElementById(id);
    $('amount').addEventListener('change',e=>{let n=Number(e.target.value);if(!Number.isFinite(n))n=6;this.amount=Math.max(1,Math.min(20,Math.round(n*2)/2));e.target.value=this.amount;this.render();});
    $('mode').addEventListener('change',e=>{this.mode=e.target.value;this.drawCurrent();if(this.mode==='market')this.loadMarket();else this.loadOwn();});
    $('period').addEventListener('change',e=>{this.period=Number(e.target.value);this.drawCurrent();if(this.mode==='own')this.loadOwn();});
  }
  number(id){const s=this._hass?.states[id]?.state;if(s==null||s===''||s==='unknown'||s==='unavailable')return null;const n=Number(s);return Number.isFinite(n)?n:null;}
  money(n){const unit=this._hass?.states[this.config.entity]?.attributes?.unit_of_measurement||'';const chf=unit.includes('CHF');return n==null?'–':new Intl.NumberFormat(chf?'de-CH':'de-DE',{style:'currency',currency:chf?'CHF':'EUR'}).format(n);}
  render(){if(!this._built||!this._hass)return;const $=id=>this.shadowRoot.getElementById(id),o=this._hass.states[this.config.entity],p=this.number(this.config.entity),low=this.number(this.config.low),high=this.number(this.config.high),trend=this.number(this.config.trend);
    $('title').textContent=this.config.title;$('subtitle').textContent=this.config.subtitle||o?.attributes?.friendly_name||'Kein Hauptpreissensor vorhanden';$('price').textContent=p==null?'–':this.money(p)+' /t';
    $('trend').hidden=trend==null;if(trend!=null)$('trend').textContent=`${trend>0?'↗':trend<0?'↘':'→'} ${trend>0?'+':''}${trend.toFixed(1).replace('.',',')} % Vorwoche`;
    const fee=Number(o?.attributes?.einblaspauschale_eur??o?.attributes?.einblaspauschale??0),extra=Number.isFinite(fee)&&fee>0?fee:0;
    $('total').textContent=p==null?'–':this.money(p*this.amount+extra);$('amountnote').textContent=p==null?'Keine Preisdaten':`${this.amount.toString().replace('.',',')} t × ${this.money(p)}${extra?' + '+this.money(extra)+' Einblaspauschale':''} · Richtwert`;
    $('perkg').textContent=p==null?'':`≈ ${this.money(p/1000)} /kg`;
    $('range').textContent=[low!=null?'Tief: '+this.money(low):'',high!=null?'Hoch: '+this.money(high):''].filter(Boolean).join('   ·   ');
    $('signal').textContent=p!=null&&low!=null&&high!=null&&high>low?((p-low)/(high-low)<=.25?'🟢 Unterer Preisbereich':(p-low)/(high-low)>=.75?'🔴 Oberer Preisbereich':'🟡 Mittlerer Preisbereich'):'';
    $('stamp').textContent=o?.last_updated?'Stand: '+new Date(o.last_updated).toLocaleDateString('de-DE'):'';
  }
  async loadMarket(){const token=++this._request;this.setStatus('Lade Eurostat-Index …');try{const rows=await fetchEurostat();if(token!==this._request||this.mode!=='market')return;this.market=rows;this.drawCurrent();}catch(e){if(token===this._request)this.setStatus('Eurostat nicht erreichbar: '+e.message);}}
  async loadOwn(){const token=++this._request,entity=this.config.entity;this._historyEntity=entity;if(!entity){this.setStatus('Kein Preissensor vorhanden');return;}
    this.setStatus('Lade Home-Assistant-Historie …');const from=new Date(Date.now()-this.period*366*86400000).toISOString();
    try{const json=await this._hass.callApi('GET','history/period/'+from+'?filter_entity_id='+encodeURIComponent(entity)+'&minimal_response');if(token!==this._request||this.mode!=='own')return;
      this.own=(json?.[0]||[]).map(x=>({time:Date.parse(x.last_changed||x.last_updated),value:Number(x.state)})).filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.value)&&x.value>0).sort((a,b)=>a.time-b.time);this.drawCurrent();
    }catch(e){if(token===this._request)this.setStatus('Recorder-Historie nicht verfügbar');}}
  setStatus(text){this.shadowRoot.getElementById('status').textContent=text;}
  drawCurrent(){const $=id=>this.shadowRoot.getElementById(id);const market=this.mode==='market';$('charttitle').textContent=market?'Energieholz-Preisindex':'Eigener Pelletpreisverlauf';$('source').textContent=market?'Quelle: Eurostat · Energieholz inkl. Pellets/Briketts · 2025 = 100':'Quelle: Home Assistant Recorder · €/t';
    const cutoff=Date.now()-this.period*365.25*86400000;const rows=(market?this.market:this.own).filter(x=>x.time>=cutoff);this.drawChart(rows,market);}
  drawChart(rows,market){const svg=this.shadowRoot.getElementById('chart');svg.replaceChildren();const ns='http://www.w3.org/2000/svg';const add=(tag,attrs,text)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!=null)el.textContent=text;svg.append(el);};
    if(rows.length<2){this.setStatus('Noch keine ausreichenden Daten');return;}
    const lo=Math.min(...rows.map(x=>x.value)),hi=Math.max(...rows.map(x=>x.value)),pad=Math.max(1,(hi-lo)*.08),min=lo-pad,max=hi+pad,t0=rows[0].time,t1=rows[rows.length-1].time;
    for(let i=0;i<4;i++)add('line',{x1:8,x2:332,y1:14+i*39,y2:14+i*39,class:'grid'});
    const points=rows.map(r=>`${(8+324*(r.time-t0)/Math.max(1,t1-t0)).toFixed(1)},${(134-120*(r.value-min)/(max-min)).toFixed(1)}`).join(' ');
    add('polyline',{points,class:'line'});add('text',{x:8,y:148,fill:'currentColor','font-size':9},new Date(t0).toLocaleDateString('de-DE'));
    add('text',{x:332,y:148,'text-anchor':'end',fill:'currentColor','font-size':9},new Date(t1).toLocaleDateString('de-DE'));
    this.setStatus(`${rows.length} Werte · ${market?'Indexpunkte':'€/t'} · Min ${lo.toFixed(1).replace('.',',')} · Max ${hi.toFixed(1).replace('.',',')}`);
  }
}
if(!customElements.get('pelletpreise-card'))customElements.define('pelletpreise-card',PelletpreiseCard);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='pelletpreise-card'))window.customCards.push({type:'pelletpreise-card',name:'Pelletpreise Card',description:'Pelletpreise und Eurostat-Energieholz-Index',preview:true});
