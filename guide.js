// Короткое описание варианта видно до начала партии и в правилах.
export const variants={
  run:'9×9 · По 10 стен',four:'7×6 · Фишки падают вниз',xo:'Классика · 3×3',
  draughts:'Русские шашки · Бой назад',pairs:'16 карт · 8 пар',flip:'8×8 · Захват по линиям',
  boxes:'Квадрат даёт ещё ход',five:'9×9 · От пяти в ряд',nim:'Берите из одного ряда',
  kalah:'По 6 лунок · 48 камней',durak:'Подкидной · 36 карт',hockey:'В реальном времени · До 5',
  chess:'Классика · Без часов',fleet:'10×10 · По 10 кораблей',twenty:'Открытые карты · Туз 1 или 11',
  domino:'Дубль-шесть · По 7 костяшек',pig:'Один кубик · До 50',penalty:'Удар и сейв · До 3',
  rps:'Тайный выбор · До 3 побед',hex:'7×7 · Шесть соседей',flood:'7×7 · Захват по цвету',
  ataxx:'7×7 · Копия или прыжок',race:'6×6 · Только вперёд',isola:'Шаг и удаление льдины',
  trail:'7×7 · Без пересечений',sos:'5×5 · Очко даёт ещё ход',sum:'Три числа из девяти',
  stacks:'До 5 фишек в башне',sim:'6 точек · 15 линий',mill:'По 9 фишек',
  darts:'По 6 дротиков',hoops:'По 8 бросков',curling:'Камни можно выбивать',
  bowling:'4 фрейма · Бонусы',amazons:'6×6 · По 2 амазонки',fox:'1 лиса · 13 гусей',
  misere:'4×4 · Тройка проигрывает',stairs:'5×5 · По 2 строителя',
  mines:'11 мин · До 6 очков',code:'3 знака · Без повторов',garden:'Группы от 2 фруктов',
  vaults:'Запомните 3 сейфа',tricks:'36 карт · 9 взяток',golf:'Игра на число ударов',
  pipes:'Поворот на 90°',treasure:'Шаг на 1 или 2 клетки',corners:'По 9 фишек',
  dice:'До 3 бросков за ход',minigo:'7×7 · Подсчёт площади',echo:'На память · До 5 очков'
};

const book='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14"/></svg>';
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
export function ruleButton(id){
  return book+'<span>'+variants[id]+'</span><b>Правила</b>'+arrow;
}

export function guide(id,info,art,color,inGame){
  const [,genre,time,goal,...paras]=info;
  return `<article class="guide" style="--tile:${color}">
    <div class="rule-art">${art}<div><small>${genre} · ${time}</small><strong>${variants[id]}</strong></div></div>
    <p class="objective"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v6q0 6-4 6T8 9Zm0 2H3v2q0 5 6 5m7-7h5v2q0 5-6 5m-3 3v5m-4 1h8"/></svg>${goal}</p>
    <ol>${paras.map(t=>'<li>'+t+'</li>').join('')}</ol>
    <p class="replay-note">${id==='hockey'?'В реванше вы поменяетесь цветами.':'В реванше первый ход переходит к другому игроку.'}</p>
    <button class="btn primary" id="rule-back">${inGame?'Вернуться к партии':'Понятно'}</button>
    ${inGame?'':'<button class="link" id="modes">Как подключиться</button>'}
  </article>`;
}

