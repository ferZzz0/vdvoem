import {register} from './board.js';
import {info,rules} from './extra.js';
import {render} from './more-ui.js';
import * as hockey from './hockey.js';
import * as durak from './durak.js';
import {packs} from './collection.js';

export const renderers={};
export const statNames={durak:'Карт',hockey:'Голов',sos:'Очки',fleet:'Попадания',domino:'Костей',pig:'Очки',twenty:'Очки',rps:'Очки',penalty:'Очки',ataxx:'Вирусы',mill:'На поле',race:'Пешки',stacks:'Башни',flood:'Клетки'};
register('durak',durak.info,durak.rule);
register('hockey',hockey.info,{...hockey.rule,init(m){hockey.rule.init(m);m.turn=m.x}});
renderers.durak=durak.render;
renderers.hockey=hockey.render;
for(const id of Object.keys(rules)){register(id,info[id],rules[id]);renderers[id]=render}
for(const pack of packs){
  Object.assign(statNames,pack.statNames);
  for(const [id,rule] of Object.entries(pack.rules)){
    register(id,pack.info[id],rule);
    renderers[id]=pack.render;
  }
}

