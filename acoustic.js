// Получаем уже разблокированный AudioContext игры. Здесь нет автозапуска,
// таймеров, обращения к DOM и изменения настроек звука на устройстве.
const channels = new WeakMap();
const silent = () => {};
const duration = 16.3;

function available(ac) {
  return ac?.state === 'running' || (ac?.state === 'suspended' && typeof ac.startRendering === 'function');
}

function channel(ac) {
  if (!channels.has(ac)) channels.set(ac, {active: new Set(), recent: new Map(), serial: 0});
  return channels.get(ac);
}

// Один монофонический буфер на все шумы. Разные участки и полосы частот
// дают шорох бумаги, сухой щелчок, гул двигателя и грохот.
function noise(ac, ch) {
  if (ch.noise) return ch.noise;
  const buffer = ac.createBuffer(1, 73600, 32000);
  const data = buffer.getChannelData(0);
  let seed = 193;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  return ch.noise = buffer;
}

// Два ранних отражения разной длины расширяют удар. Без обратной связи
// и длинного реверберационного шлейфа, который мешал бы пропуску.
function reflections(ac, input, bus, nodes) {
  if (!ac.createStereoPanner || !ac.createDelay) return;
  const damp = ac.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 1650;
  damp.Q.value = .3;
  nodes.push(damp);
  input.connect(damp);
  for (const [time, pan, level] of [[.043, -.53, .168], [.091, .57, .12]]) {
    const delay = ac.createDelay(.1);
    const gain = ac.createGain();
    const panner = ac.createStereoPanner();
    nodes.push(delay, gain, panner);
    delay.delayTime.value = time;
    gain.gain.value = level;
    panner.pan.value = pan;
    damp.connect(delay);
    delay.connect(gain);
    gain.connect(panner);
    panner.connect(bus);
  }
}

// Планируем по часам аудиоконтекста. При входе с середины видео
// начинаем с нужного места огибающей, без повторного запуска атаки.
function schedule(ac, ch, offset, scene, write) {
  const now = ac.currentTime;
  const start = now - offset;
  const bus = ac.createGain();
  const input = scene ? ac.createGain() : bus;
  const nodes = scene ? [input, bus] : [bus];
  const live = new Map();
  let closed = false, serial = scene ? 0 : ++ch.serial;
  function release() {
    if (!ch.active.delete(entry)) return;
    if (ch.orbit === entry) ch.orbit = null;
    for (const node of nodes) node.disconnect();
    nodes.length = 0;
  }
  function stop() {
    if (!live.size || (closed && available(ac))) return;
    closed = true;
    const t = ac.currentTime;
    const end = t + (scene ? .024 : .012);
    const fade = available(ac) && t > now;
    if (fade) {
      const gain = bus.gain;
      const level = gain.value;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(level, t);
      gain.linearRampToValueAtTime(0, end);
    }
    for (const [source, part] of live) {
      // Пропуск за несколько миллисекунд до залпа не должен пропустить
      // его атаку сквозь плавное затухание уже звучащего фона.
      if (!fade || part.begin >= t || part.end <= t) {
        try { source.stop(t); } catch {}
        part.detach();
      } else if (part.end > end) {
        try { source.stop(end); } catch { part.detach(); }
      }
    }
  }
  const entry = {stop, scene};
  ch.active.add(entry);
  if (scene) ch.orbit = entry;
  bus.connect(ac.destination);
  if (offset > 0) {
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + .009);
  }
  function sound(at, length, from, to, peak, attack, hold, q, type, pan) {
    const shift = q ? ++serial * .317 : 0;
    const left = start + at, right = left + length;
    if (right <= now) return;
    const t = Math.max(left, now);
    const age = t - left;
    const gain = ac.createGain();
    const source = q ? ac.createBufferSource() : ac.createOscillator();
    const filter = q ? ac.createBiquadFilter() : null;
    const spatial = pan && ac.createStereoPanner ? ac.createStereoPanner() : null;
    function detach() {
      source.onended = null;
      source.disconnect();
      filter?.disconnect();
      spatial?.disconnect();
      gain.disconnect();
      live.delete(source);
      if (!live.size) release();
    }
    source.onended = detach;
    live.set(source, {detach, begin:t, end:right});
    if (filter) {
      source.buffer = noise(ac, ch);
      source.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = q;
      source.connect(filter);
    } else source.type = type;
    (filter || source).connect(gain);
    if (spatial) {
      spatial.pan.value = pan;
      gain.connect(spatial);
      spatial.connect(input);
    } else gain.connect(input);
    const hz = (filter || source).frequency;
    hz.setValueAtTime(from * (to / from) ** (age / length), t);
    hz.exponentialRampToValueAtTime(to, right);
    const top = Math.max(attack, hold);
    const knee = top + (length - top) * .34;
    const level = age < attack ? age / attack : age <= top ? 1 :
      age < knee ? 1 - .73 * (age - top) / (knee - top) : .27 * (length - age) / (length - knee);
    const env = gain.gain;
    env.setValueAtTime(peak * level, t);
    if (age < attack) env.linearRampToValueAtTime(peak, left + attack);
    if (age < hold && hold > attack) env.linearRampToValueAtTime(peak, left + hold);
    if (age < knee) env.linearRampToValueAtTime(peak * .27, left + knee);
    env.linearRampToValueAtTime(0, right);
    if (q) source.start(t, (shift + age) % source.buffer.duration);
    else source.start(t);
    source.stop(right);
  }
  const air = (t, d, f, end, vol, attack = .003, q = .8, hold = 0, pan = 0) =>
    sound(t, d, f, end, vol, attack, hold, q, null, pan);
  const hit = (t, d, f, end, vol, attack = .002, type = 'sine') =>
    sound(t, d, f, end, vol, attack, 0, 0, type, 0);
  try {
    if (scene) {
      input.connect(bus);
      reflections(ac, input, bus, nodes);
    }
    write(air, hit);
  }
  catch { stop(); }
  if (!live.size) release();
  return stop;
}

// Остановка по настройке звука, при уходе из игры или смене сцены.
export function stopSounds(ac) {
  const ch = channels.get(ac);
  if (!ch) return;
  for (const entry of ch.active) entry.stop();
  ch.recent.clear();
  ch.noise = null;
}

const byGame = {
  durak:'card', pairs:'card', tricks:'card', twenty:'card', vaults:'card',
  dice:'roll', pig:'roll', hockey:'bounce', hoops:'bounce', penalty:'bounce',
  golf:'throw', darts:'throw', curling:'throw', bowling:'throw', fleet:'throw',
  xo:'tap', boxes:'tap', sos:'tap', sim:'tap', misere:'tap', code:'tap',
  echo:'tap', pipes:'tap', mines:'tap', flood:'tap', garden:'tap', trail:'tap'
};

const effects = {
  tap(air, hit) {
    hit(0, .049, 658, 253, .045);
    air(0, .029, 2600, 900, .045);
  },
  card(air, hit) {
    air(0, .092, 1750, 4900, .056, .025, 1.4);
    air(.038, .074, 3300, 930, .083, .009);
    hit(.054, .05, 380, 169, .035);
  },
  piece(air, hit) {
    air(0, .025, 2900, 1080, .087);
    hit(0, .067, 415, 212, .051, .0015, 'triangle');
    hit(.002, .033, 1090, 737, .022);
    air(.024, .044, 980, 380, .046);
  },
  roll(air, hit) {
    // Удары кости постепенно становятся тише, интервалы сокращаются.
    air(0, .19, 1620, 724, .048, .014);
    const times = [.008, .076, .127, .164, .19];
    times.forEach((t, i) => {
      const k = 1 - i * .135;
      hit(t, .048 * k, i % 2 ? 1100 : 780, 325, .036 * k, .001, 'triangle');
      air(t, .034 * k, 3540 - 340 * i, 920, .098 * k, .001);
    });
  },
  throw(air, hit) {
    air(0, .135, 680, 2350, .076, .048);
    air(.042, .139, 1730, 372, .077, .012);
    hit(.039, .068, 336, 147, .039);
  },
  bounce(air, hit) {
    hit(0, .105, 253, 81, .063, .002, 'triangle');
    hit(.002, .055, 623, 254, .022);
    air(.001, .042, 2100, 670, .066);
  },
  goal(air, hit) {
    hit(0, .172, 261, 62, .081, .004, 'triangle');
    air(0, .068, 3250, 840, .13);
    air(.018, .271, 1250, 320, .146, .047);
    air(.042, .062, 3940, 1720, .057);
    air(.089, .07, 2890, 910, .043);
  },
  chat(air, hit) {
    hit(0, .079, 459, 1098, .039, .008);
    air(.004, .062, 2010, 954, .035);
  },
  result(air, hit) {
    air(0, .172, 830, 2260, .077, .055);
    hit(.049, .171, 288, 70, .071, .003, 'triangle');
    air(.049, .216, 2400, 540, .116, .003);
    air(.077, .188, 3710, 1600, .036, .01, 1.9);
  }
};

// playEffect(ac, 'move', gameId) выбирает материал по игре.
// Явный вид события имеет приоритет. Возвращает функцию остановки.
export function playEffect(ac, event = 'move', gameId = '') {
  if (!available(ac)) return silent;
  const kind = event === 'move' ? (byGame[gameId] || 'piece') : event;
  if (!Object.hasOwn(effects, kind)) return silent;
  const ch = channel(ac);
  const t = ac.currentTime;
  // Оставляем место для гола, сообщения и результата даже во время
  // серии рикошетов. Друг на друга эти сигналы одного типа не накладываем.
  const priority = kind === 'goal' ? .29 : kind === 'chat' ? .08 : kind === 'result' ? .27 : 0;
  if (t - (ch.recent.get(kind) ?? -1) < (priority || .028)) return silent;
  if (!priority) {
    let count = 0;
    for (const entry of ch.active) if (!entry.scene) count++;
    if (count >= 4) return silent;
  }
  ch.recent.set(kind, t);
  return schedule(ac, ch, 0, false, effects[kind]);
}

function orbit(air, hit) {
  // Земля. Низкий широкополосный гул, далёкий ветер и смена ракурса.
  air(0, 5.84, 98, 175, .155, .62, 1.4, 2.85);
  air(.07, 3.28, 730, 280, .048, .91, 1.1, 1.49, -.24);
  air(1.63, 1.24, 164, 580, .135, .4, 1.16, 0, .28);
  hit(2.05, .49, 118, 45, .046, .014, 'triangle');

  // Поворот орудия. Сервопривод, зацепление зубцов, два фиксатора.
  air(2.05, 2.94, 247, 118, .19, .23, 3.2, 1.21);
  air(2.12, 1.63, 1230, 530, .063, .29, 3.5, 0, -.38);
  for (let i = 0; i < 6; i++) {
    const t = 2.15 + i * .084 + i * i * .006;
    air(t, .071, 2480, 610, .081 - i * .007, .002, 1.35, 0, -.32);
  }
  for (const [t, pan] of [[3.06, -.36], [3.19, .31], [5.66, -.12]]) {
    hit(t, .119, 301, 81, .049, .003, 'triangle');
    air(t, .097, 3700, 940, .119, .001, 1.32, 0, pan);
    air(t + .019, .255, 1560, 1130, .081, .004, 6, 0, -pan);
  }

  // Нарастание заряда и обрыв перед выстрелом. Узкие полосы шума
  // передают вращение без непрерывного чистого тона.
  air(2.67, 3.22, 107, 946, .276, 3.09, 4.2);
  air(3.21, 2.68, 496, 2380, .126, 2.56, 6.4, 0, .19);
  air(4.09, 1.81, 92, 176, .308, 1.62, 1.72);
  air(4.96, .93, 1620, 5030, .064, .81, 1.35, 0, -.29);

  // Импульс, механическая отдача и след луча.
  hit(5.95, .47, 289, 49, .139, .003, 'triangle');
  hit(5.95, .137, 1570, 83, .077);
  air(5.95, .167, 4470, 912, .201, .001);
  air(5.963, .308, 3150, 195, .488, .008, 18.7);
  air(6.017, .442, 2150, 189, .288, .019, 9.74, 0, .346);
  air(5.95, 1.05, 1680, 153, .267, .012);
  air(5.97, 1.78, 386, 83, .253, .04, 2.1, .41);
  air(6.09, 1.58, 2850, 820, .09, .093, 3.41, .273, .33);
  hit(6.123, .218, 228, 72, .068, .003, 'triangle');
  air(6.123, .28, 2200, 638, .138, .002, 1.86, 0, -.42);
  air(6.74, .83, 156, 907, .153, .77, 1.32);

  // Контакт с поверхностью и разрыв коры.
  hit(7.61, .727, 129, 34, .13, .004);
  hit(7.68, .471, 178, 39, .071, .021, 'triangle');
  air(7.61, .226, 2370, 512, .168, .003);
  air(7.61, 1.68, 632, 95, .275, .011);
  air(7.65, 1.89, 84, 182, .26, .084, 1.04, 1.54);
  for (const [i, t] of [7.831, 8.136, 8.448, 8.57, 8.97, 9.245].entries()) {
    const pan = i % 2 ? -.43 : .36;
    air(t, .101 + i * .013, 2160 + i * 283, 516, .103, .002, 1.17, 0, pan);
    if (i % 2) air(t + .023 + i * .005, .089, 3720 - i * 310, 1091, .071, .003, 1.8, 0, -pan);
    air(t + .012, .251 + .049 * (i % 3), 283 + 60 * i, 88, .149, .013, 1.25, 0, pan);
  }
  air(8.82, .65, 262, 1640, .159, .572, 1.3);

  // Основной взрыв и расходящиеся фронты раската.
  hit(9.5, .76, 158, 33, .157, .006, 'triangle');
  air(9.5, .52, 3670, 620, .207, .003);
  air(9.534, .39, 1880, 183, .158, .004, 1.31, 0, -.41);
  air(9.603, .65, 1024, 376, .157, .004, 1.37, 0, .38);
  air(9.5, 1.98, 1320, 124, .298, .017);
  air(9.52, 4.03, 175, 51, .387, .064, .74, .29);
  hit(9.79, .84, 107, 36, .061, .041);
  air(9.76, 2.65, 364, 71, .262, .14, .92, 0, -.31);
  air(10.21, 3.15, 258, 107, .256, .175, .73, 0, .36);
  air(10.74, 3.17, 94, 43, .222, .39, 1.13);

  // Обломки и пыль. Звук растворяется до ухода титра.
  for (const [i, t] of [9.83, 10.161, 10.235, 10.628, 11.06, 11.78, 12.26].entries()) {
    const pan = i % 2 ? .56 : -.47;
    air(t, .28, 4480 - i * 241, 507, .104 - i * .009, .008, 1.6, 0, pan);
  }
  air(9.93, 4.79, 3370, 879, .073, .147, 1.1, .55, -.25);
  air(10.67, 4.89, 980, 461, .087, .472, 1.2, 0, .31);
  air(12.68, 3.43, 210, 78, .154, .41, 1.08);
  air(12.81, 3.42, 1590, 397, .041, .297, 1.2);
  hit(13.05, .775, 112, 45, .052, .029, 'triangle');
}

// Синхронно с первым нарисованным кадром. offset — сколько секунд уже
// прошло с начала сцены. Возвращённая функция отключает только этот показ.
export function playOrbit(ac, offset = 0) {
  if (!available(ac) || !Number.isFinite(offset)) return silent;
  const ch = channel(ac);
  ch.orbit?.stop();
  if (offset >= duration) return silent;
  return schedule(ac, ch, Math.max(offset, 0), true, orbit);
}
