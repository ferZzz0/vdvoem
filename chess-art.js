// Силуэты с общими пропорциями основания. Все детали в координатах 64×64.
const pieces=new Map();
export function chessPiece(char){
  if(pieces.has(char))return pieces.get(char);
  if(typeof char!=='string'||!/^[kqrbnp]$/i.test(char))return '';
  const shape=char.toUpperCase(),light=shape===char;
  const edge='#171717',body=light?'#f3f3f3':'#343434';
  const shadow=light?'#bababa':'#222222',glint=light?'#ffffff':'#a3a3a3';
  const trim=light?'#969696':'#bcbcbc',detail=light?edge:'#f9f9f9';
  const path=d=>`<path d="${d}"/>`;
  const fill=(color,d)=>`<path fill="${color}" stroke="none" d="${d}"/>`;
  const line=(color,d,w=2.6)=>`<path fill="none" stroke="${color}" stroke-width="${w}" d="${d}"/>`;
  const finial=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${trim}" stroke-width="2.6"/>`;
  function stem(y,width,foot=17){
    return path(`M${32-width} ${y} Q24 42 ${32-foot} 49 H${32+foot} Q40 42 ${32+width} ${y}Z`)
      +fill(shadow,`M31 ${y+1} H${30+width} Q39 42 ${28+foot} 48 H32 Q36 40 31 ${y+1}Z`)
      +line(glint,`M${36-width} ${y+2} Q28 40 24 44`,2.4);
  }
  function band(y,width){
    return path(`M${32-width} ${y} h${width*2} a2.8 2.8 0 0 1 0 5.6 h-${width*2} a2.8 2.8 0 0 1 0 -5.6Z`)
      +line(trim,`M${34-width} ${y+2.7}h${2*width-4}`,2.2);
  }
  function base(width){
    const l=32-width,r=32+width;
    return path(`M${l+5} 48H${r-5}Q${r} 49 ${r+1} 55 Q${r+2} 58 ${r-1} 58H${l+1} Q${l-2} 58 ${l-1} 55 Q${l} 49 ${l+5} 48Z`)
      +fill(shadow,`M${l+2} 54H${r-1}L${r} 56.4H${l+1}Z`)
      +line(glint,`M${l+6} 51.4H${r-9}`,2.1)
      +fill(shadow,`M${r-10} 49H${r-6}L${r-2} 54H${r-8}Z`);
  }
  let ink='';
  switch(shape){
    case 'P':
      ink=stem(34,7,14)
        +path('M25 31C15 22 21 11 32 11C43 11 49 22 39 31Z')
        +fill(shadow,'M35 13Q43 24 27 28L38 29Q47 19 35 13Z')
        +line(glint,'M25 21Q26 16 31 16',3.3)+band(29,9)+base(17);
      break;
    case 'R':
      ink=path('M18 22H46L47 48H17Z')
        +fill(shadow,'M33 25H44L45 47H33Z')
        +line(glint,'M23 27L22 41',3)
        +path('M12 9H21V16H27V9H37V16H43V9H52V22L46 27H18L12 22Z')
        +fill(shadow,'M46 10.5H50V21L45 25H36Q47 21 46 10.5Z')
        +line(glint,'M17 21H47',2.6)+band(42,16)+base(21);
      break;
    case 'N':
      ink=path('M18 48Q19 40 29 32L31 27L19 34Q13 38 9 32L8 28L21 13L20 6L28 10L32 5L35 11C50 14 55 31 51 48Z')
        +fill(shadow,'M36 15Q52 21 49 46H38Q47 31 36 15Z')
        +line(glint,'M35 17Q45 26 41 39',3)
        +line(detail,'M28 34Q35 29 34 24',2.6)
        +line(detail,'M23 19L25 18',3.6)
        +line(detail,'M14 29L15 28',2.6)
        +line(edge,'M38 12L37 19M45 16L42 22M50 22L46 27',2.4)
        +base(21);
      break;
    case 'B':
      ink=stem(35,9)
        +path('M24 33C14 26 21 18 32 8C43 18 50 26 40 33Z')
        +fill(shadow,'M32 13Q41 26 32 31H39Q47 26 32 13Z')
        +line(glint,'M24 26L26 22',2.8)
        +line(detail,'M39 16L31 26',3.8)
        +finial(32,7,3.8)+band(32,12)+base(20);
      break;
    case 'Q':
      ink=stem(34,11)
        +path('M18 32L8 15L21 23L19 10L28 21L32 7L36 21L45 10L43 23L56 15L46 32Z')
        +fill(shadow,'M33 25L50 21L45 31H33Z')
        +line(glint,'M19 26L30 26',2.4)
        +finial(8,15,3.1)+finial(19,10,3.1)+finial(32,7,3.6)+finial(45,10,3.1)+finial(56,15,3.1)
        +band(31,13)+base(22);
      break;
    case 'K':
      ink=stem(35,11)
        +path('M29 4H35V9H40V15H35V23H29V15H24V9H29Z')
        +path('M20 33C6 20 18 13 27 19L32 24L37 19C46 13 58 20 44 33Z')
        +fill(shadow,'M34 26Q42 18 47 21Q49 24 43 31H34Z')
        +line(glint,'M19 24L23 28',3.4)
        +line(edge,'M32 24V32',2.6)
        +band(32,13)+base(22);
      break;
  }
  const drawing=`<svg class="royal" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="58" rx="${shape==='P'?19:23}" ry="3.4" fill="#10101038" stroke="none"/><g fill="${body}" stroke="${edge}" stroke-width="3.15" stroke-linecap="round" stroke-linejoin="round">${ink}</g></svg>`;
  pieces.set(char,drawing);
  return drawing;
}
