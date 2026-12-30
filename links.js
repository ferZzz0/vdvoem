// Два независимых способа подключения. В локальном режиме нет MQTT и внешних ICE-серверов.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode(n = 8) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), x => alphabet[x & 31]).join('');
}
export const roomFormat = /^[a-zA-Z0-9_-]{32}$/;
const NO_ROUTE = 'Браузер не нашёл локальный адрес. Проверьте подключение к Wi-Fi и доступ к локальной сети. Если iPhone раздаёт интернет, попробуйте подключить оба телефона к обычному роутеру.';
export const LOCAL_FAIL = 'Не удалось передать данные между телефонами. Убедитесь, что они в одной сети Wi-Fi без изоляции устройств. Если один iPhone в режиме модема, попробуйте обычный роутер или режим «Онлайн».';
export const CLOUD_FAIL = 'Не удалось установить соединение. Проверьте интернет на обоих устройствах. Если сеть блокирует онлайн-сервис, попробуйте другую сеть.';
const LOST = 'Связь с другим игроком прервалась. Чтобы сыграть ещё раз, создайте новую игру.';
const BROKER = 'Нет связи с ConnectMQ. Проверьте интернет или попробуйте позже. Режим «Рядом» доступен без этого сервиса.';

function isLocalCandidate(line) {
  const part = line.split(/\s+/);
  if (part[1] !== '1' || part[6] !== 'typ' || part[7] !== 'host' || !/^udp$/i.test(part[2])) return false;
  const ip = part[4];
  return /^[a-z0-9-]{1,63}\.local\.?$/i.test(ip) ||
    /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|169\.254\.)/.test(ip) && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) ||
    /^(?:f[cd][\da-f]{2}|fe[89ab][\da-f]):[a-f0-9:]+$/i.test(ip);
}

// Safari может прислать адрес только в событии icecandidate. Сохраняем и такие адреса.
function localSdp(sdp, extra = []) {
  const lines = sdp.split(/\r?\n/).filter(Boolean);
  if (lines.filter(s => s.startsWith('m=')).length !== 1 ||
      !lines.some(s => s.startsWith('m=application ') && s.includes('webrtc-datachannel')) ||
      !lines.some(s => s.startsWith('a=fingerprint:')) || !lines.some(s => s.startsWith('a=ice-ufrag:'))) {
    throw Error('Неверные параметры подключения. Снова отсканируйте QR-код игры.');
  }
  const candidates = [...new Set([...lines.filter(s => s.startsWith('a=candidate:')), ...extra].filter(isLocalCandidate))];
  if (!candidates.length) throw Error(NO_ROUTE);
  const description = lines.filter(s => !/^a=(?:candidate:|end-of-candidates|remote-candidates:)/i.test(s))
    .map(s => s.startsWith('c=') ? 'c=IN IP4 0.0.0.0' : s);
  return [...description, ...candidates, 'a=end-of-candidates', ''].join('\r\n');
}

const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const decode = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
async function transform(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const output = new Uint8Array(16384);
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    if (length + value.length > output.length) {
      await reader.cancel();
      throw Error('Слишком много данных.');
    }
    output.set(value,length);
    length += value.length;
  }
  return output.slice(0,length);
}

async function makeTicket(sdp, host, session) {
  let payload = new TextEncoder().encode(sdp);
  if (payload.length > 16384) throw Error('Слишком длинное описание соединения. Попробуйте другую сеть.');
  let codec = 'T';
  if (window.CompressionStream && window.DecompressionStream) {
    payload = await transform(payload, new CompressionStream('deflate'));
    codec = 'Z';
  }
  return `VD2.${host?'A':'B'}${codec}.${session}.${encode(payload)}`;
}

export async function readTicket(raw, host, session) {
  const code = raw.replace(/\s+/g,'');
  const match = /^VD2\.([AB])([TZ])\.([A-HJ-NP-Z2-9]{12})\.([a-zA-Z0-9_-]{80,22000})$/.exec(code);
  if (!match) throw Error('Это не код игры «Вдвоём». Проверьте код и попробуйте ещё раз.');
  const [,kind,codec,id,body] = match;
  if (host && (kind !== 'B' || id !== session)) throw Error('Нужен ответный QR-код именно этой партии.');
  if (!host && kind !== 'A') throw Error('Нужен начальный QR-код с телефона, создавшего игру.');
  if (codec === 'Z' && !window.DecompressionStream) throw Error('Для этого QR-кода нужен более новый браузер. Обновите iOS.');
  let bytes;
  try {
    bytes = decode(body);
    if (codec === 'Z') bytes = await transform(bytes, new DecompressionStream('deflate'));
  } catch {
    throw Error('Код повреждён. Скопируйте или отсканируйте его ещё раз.');
  }
  return {id, description:{type:host?'answer':'offer',sdp:localSdp(new TextDecoder().decode(bytes))}};
}

export class Nearby {
  constructor(host, events) {
    this.events = events;
    this.host = host;
    this.id = host ? randomCode(12) : '';
    this.stopped = false;
    this.pc = new RTCPeerConnection({iceServers:[],bundlePolicy:'max-bundle'});
    this.extra = [];
    this.pc.onicecandidate = ({candidate}) => {
      if (candidate?.candidate) this.extra.push('a='+candidate.candidate);
      if (!candidate) this.gathered?.();
    };
    this.pc.onicegatheringstatechange = () => {
      if (this.pc.iceGatheringState === 'complete') this.gathered?.();
    };
    this.pc.oniceconnectionstatechange = () => {
      if (this.pc.iceConnectionState === 'failed') this.fail(this.opened ? LOST : LOCAL_FAIL);
    };
    if (host) this.bind(this.pc.createDataChannel('vd2',{ordered:true}));
    else this.pc.ondatachannel = e => this.bind(e.channel);
  }
  bind(channel) {
    if (this.stopped || this.dc || channel.label !== 'vd2') { channel.close(); return; }
    this.dc = channel;
    channel.onmessage = e => { if (!this.stopped) this.events.data(e.data); };
    channel.onclose = channel.onerror = () => this.fail(this.opened ? LOST : LOCAL_FAIL);
    channel.onopen = () => {
      if (this.stopped || this.opened) return;
      this.opened = true;
      this.events.open();
    };
    if (channel.readyState === 'open') channel.onopen();
  }
  async offer() { return this.gather(await this.pc.createOffer()); }
  async accept(ticket) {
    this.id = ticket.id;
    await this.pc.setRemoteDescription(ticket.description);
    if (!this.host) return this.gather(await this.pc.createAnswer());
  }
  async gather(description) {
    const wait = new Promise(resolve => {this.gathered = resolve;});
    await this.pc.setLocalDescription(description);
    if (this.pc.iceGatheringState !== 'complete') {
      this.timer = setTimeout(this.gathered,6500);
      await wait;
      clearTimeout(this.timer);
    }
    if (!this.stopped) return makeTicket(localSdp(this.pc.localDescription.sdp,this.extra),this.host,this.id);
  }
  send(data) {
    if (this.dc?.readyState !== 'open') throw Error(LOST);
    this.dc.send(data);
  }
  fail(reason) { if (!this.stopped) this.events.fail(reason); }
  close() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.gathered?.();
    this.dc?.close();
    this.pc.close();
  }
}

// Тестовый публичный брокер. В URL после # лежат 8 байт адреса комнаты
// и 16 случайных байт ключа AES-GCM. На брокер отправляется только адрес и шифротекст.
const broker='wss://broker.connectmq.com:8084/mqtt';
const utf8=new TextEncoder();
const lostOnline='Потеряно соединение с ConnectMQ. Создайте новую игру, когда интернет восстановится.';
export class Online {
  constructor(host,events) {
    this.events=events;
    this.host=host;
    this.stopped=false;
    this.me=randomCode(16);
    this.other='';
    this.tx=0;
    this.rx=0;
    this.outbox=Promise.resolve();
    this.inbox=Promise.resolve();
  }
  async start(code) {
    const {connect}=await import('./assets/mqtt.js');
    const ticket=this.host ? crypto.getRandomValues(new Uint8Array(24)) : decode(code);
    if(ticket.length!==24) throw Error('Неверное приглашение');
    this.id=encode(ticket.slice(0,8));
    this.key=await crypto.subtle.importKey('raw',ticket.slice(8),'AES-GCM',false,['encrypt','decrypt']);
    if(this.stopped) return;
    const topic='vdxo/v2/'+this.id+'/';
    const incoming=topic+(this.host?'host':'guest');
    this.outgoing=topic+(this.host?'guest':'host');
    this.timer=setTimeout(()=>this.fail(BROKER),16000);
    this.connect=()=>{
      if (this.stopped) return;
      const client=this.client=connect(broker,{
        clientId:'vdxo'+randomCode(16), clean:true, reconnectPeriod:0, connectTimeout:10000,
        keepalive:30, protocolVersion:4, queueQoSZero:false, timerVariant:'native'
      });
      const stale=()=>this.stopped || this.client!==client;
      const lost=()=>{
        if(stale()) return;
          if(this.restoring) this.waitToReconnect();
        else if(this.opened) this.recover();
        else this.fail(BROKER);
      };
      client.on('error',lost);
      client.on('close',lost);
      client.on('message',(topic,payload,packet)=>{
        if (stale() || topic!==incoming || packet.retain || payload.length>5500 || payload.length<30) return;
        this.inbox=this.inbox.then(()=>this.read(payload,incoming)).catch(()=>{ /* чужой или повреждённый пакет */ });
      });
      client.on('connect',()=>{
        if(stale()) return;
        client.subscribe(incoming,{qos:1},(err,granted)=>{
          if(stale()) return;
            if(err || !granted?.length || granted[0].qos>1){
              if(this.restoring)this.waitToReconnect();else this.fail(BROKER);
              return;
            }
          clearTimeout(this.timer);
          if(this.restoring) {
            this.restoring=false;
              this.clearRecovery();
            this.events.restored();
          } else if(this.host) {
            this.events.room(encode(ticket));
            this.timer=setTimeout(()=>this.fail('Никто не вошёл за 10 минут. Создайте новое приглашение.'),600000);
          } else {
            this.timer=setTimeout(()=>this.fail('Друг не отвечает. Проверьте приглашение. Создатель должен держать игру открытой.'),24000);
            this.packet('join');
            this.retry=setInterval(()=>this.packet('join'),4500);
          }
        });
      });
    };
    this.connect();
  }
  recover() {
    if(!this.opened || this.stopped || this.restoring) return;
    this.restoring=true;
    this.retries=0;
    this.events.restoring();
    this.timer=setTimeout(()=>this.fail(lostOnline),32000);
    this.rejoin=()=>{
      if(!this.restoring||this.stopped||this.client)return;
      clearTimeout(this.restart);
      if(navigator.onLine===false){this.restart=setTimeout(this.rejoin,1600);return}
      try{this.connect()}catch{this.waitToReconnect()}
    };
    window.addEventListener('online',this.rejoin);
    this.waitToReconnect();
  }
  waitToReconnect() {
    if(!this.restoring||this.stopped)return;
    const old=this.client;
    this.client=null;
    old?.end(true);
    clearTimeout(this.restart);
    const delay=Math.min(4500,650*2**this.retries++);
    this.restart=setTimeout(this.rejoin,delay);
  }
  clearRecovery(){
    clearTimeout(this.restart);
    if(this.rejoin)window.removeEventListener('online',this.rejoin);
    this.rejoin=null;
  }
  packet(kind,body='',to=this.other,live=false) {
    const seq=++this.tx;
    const data=utf8.encode(JSON.stringify({kind,from:this.me,to,seq,body}));
    this.outbox=this.outbox.then(async()=>{
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(this.outgoing)},this.key,data);
      if(this.restoring) return;
      const active=this.client;
      if(!active?.connected) {this.recover();return;}
      active.publish(this.outgoing,encode(iv)+encode(new Uint8Array(cipher)),{qos:live?0:1,retain:false},err=>{
        if(err && this.client===active) this.recover();
      });
    }).catch(()=>this.fail(lostOnline));
  }
  async read(payload,topic) {
    if(this.stopped) return;
    const raw=decode(new TextDecoder().decode(payload));
    const text=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12),additionalData:utf8.encode(topic)},this.key,raw.slice(12));
    if(this.stopped) return;
    const {kind,from,to,seq,body}=JSON.parse(new TextDecoder().decode(text));
    if(typeof from!=='string' || !/^[A-HJ-NP-Z2-9]{16}$/.test(from) || from===this.me ||
      !Number.isSafeInteger(seq) || seq<1 || (to && to!==this.me)) return;
    if(this.host && kind==='join' && this.other && this.other!==from) {
      this.packet('full','',from);return;
    }
    if(this.other && this.other!==from || seq<=this.rx) return;
    if(!this.host && !this.opened && kind==='full' && to===this.me) {
      this.fail('В комнате уже двое. Попросите друга создать новую игру.');return;
    }
    if((this.host && kind==='join') || (!this.host && kind==='welcome' && to===this.me)) {
      this.rx=seq;
      this.other=from;
      if(this.host) this.packet('welcome');
      if(!this.opened) {
        this.opened=true;
        clearTimeout(this.timer);
        clearInterval(this.retry);
        this.events.open();
      }
    } else if(this.opened && kind==='data' && to===this.me && from===this.other) {
      this.rx=seq;
      this.events.data(body);
    }
  }
  send(data,live=false) {
    if(!this.opened || this.stopped) throw Error(lostOnline);
    if(this.restoring) return;
    this.packet('data',data,this.other,live);
  }
  fail(reason){ if(!this.stopped) this.events.fail(reason); }
  close(){
    this.stopped=true;
    this.clearRecovery();
    clearTimeout(this.timer);
    clearInterval(this.retry);
    const client=this.client;
    if(!client) return;
    this.outbox.finally(()=>{
      const timer=setTimeout(()=>client.end(true),1900);
      client.end(!client.connected,()=>clearTimeout(timer));
    });
  }
}

