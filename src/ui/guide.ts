// A compact, Russian field guide for new Legends Arena players.
import { el } from './menu';

const CSS = `
.la-guide{position:absolute;inset:0;z-index:30;overflow:auto;padding:clamp(14px,3vw,30px);color:#dce8fa;background:radial-gradient(ellipse at 50% 0%,#20385a 0%,#0a1120 72%);font-family:system-ui,sans-serif}
.la-guide-wrap{max-width:1080px;margin:0 auto}
.la-guide-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px}
.la-guide-title{margin:0;color:#f1dfaa;font-family:Cinzel,Georgia,serif;font-size:clamp(24px,4vw,34px);letter-spacing:1px}
.la-guide-lead{max-width:760px;color:#a9bdd8;line-height:1.6;margin:6px 0 20px;font-size:14px}
.la-guide-back{margin-left:auto;border:1px solid #526b8c;background:#172943;color:#e6efff;border-radius:8px;padding:10px 16px;font-weight:800;cursor:pointer}
.la-guide-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px;margin:0 0 24px}
.la-guide-step,.la-guide-card{border:1px solid #304968;border-radius:13px;background:linear-gradient(145deg,rgba(23,41,67,.96),rgba(10,18,32,.96));padding:16px;box-shadow:0 10px 26px #0003}
.la-guide-step b{display:block;color:#f0d78e;font-size:14px;margin-bottom:7px}
.la-guide-step p,.la-guide-card p{margin:0;color:#a9bdd8;font-size:13px;line-height:1.6}
.la-guide-section{margin:24px 0}
.la-guide-section h2{margin:0 0 12px;color:#e6d7a8;font-family:Cinzel,Georgia,serif;font-size:19px;letter-spacing:.7px}
.la-guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.la-guide-card h3{margin:0 0 8px;color:#f0d78e;font-size:15px}
.la-guide-tag{display:inline-block;margin:0 0 8px;padding:3px 8px;border:1px solid #526b8c;border-radius:20px;color:#9fbce0;font-size:10px;font-weight:900;letter-spacing:.7px;text-transform:uppercase}
.la-guide-card ul{margin:8px 0 0;padding-left:18px;color:#a9bdd8;font-size:13px;line-height:1.65}
.la-guide-note{border-left:3px solid #c9a84a;padding:10px 13px;margin:14px 0;color:#c8d6e8;background:#18263a;border-radius:0 8px 8px 0;font-size:13px;line-height:1.6}
.la-guide-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.la-guide-control{padding:13px;border:1px solid #304968;border-radius:10px;background:#101c2d;color:#a9bdd8;font-size:13px;line-height:1.6}
.la-guide-control strong{color:#f0d78e}
@media(max-width:560px){.la-guide{padding:13px}.la-guide-back{padding:9px 12px}.la-guide-section h2{font-size:17px}}
`;
let ready=false;
function ensureCss():void{if(ready)return;ready=true;const style=document.createElement('style');style.textContent=CSS;document.head.append(style);}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function card(title:string,tag:string,copy:string,items:string[]=[]):HTMLElement{
 const c=node('article','la-guide-card');c.append(node('span','la-guide-tag',tag),node('h3','',title),node('p','',copy));
 if(items.length){const ul=node('ul','');for(const item of items)ul.append(node('li','',item));c.append(ul);}return c;
}
export function openGuide(container:HTMLElement):()=>void{
 ensureCss();const root=node('section','la-guide');const wrap=node('div','la-guide-wrap');const head=node('header','la-guide-head');
 const title=node('h1','la-guide-title','Как играть в Legends Arena');const back=node('button','la-guide-back','Назад');back.type='button';back.addEventListener('click',close);head.append(title,back);
 const lead=node('p','la-guide-lead','Добро пожаловать на арену! Здесь собраны правила режимов, первые шаги, управление, цели матча и объяснение наград. Начни с короткого плана ниже — остальное можно читать по мере игры.');
 const steps=node('div','la-guide-steps');
 for(const [n,t,d] of [['01 · Выбери режим','Реши, во что хочешь играть','Для первого знакомства подойдут «Возрождение» или тренировочная «Практика».'],['02 · Выбери героя','Подбери роль и умения','Посмотри описание героя, его роль и способности. В королевской битве также выбери два знака.'],['03 · Играй на цель','Не забывай про задачу режима','Устраняй противников, собирай ресурсы и помогай команде. В 5 на 5 продвигай линии и разрушай Святилище.'],['04 · Получай награды','Следи за итогами матча','Очки рейтинга отражают игровые результаты, а Лавры выдаются за участие в подходящих матчах.']]){
  const s=node('article','la-guide-step');s.append(node('b','',n),node('p','',d));steps.append(s);
 }
 const modes=node('section','la-guide-section');modes.append(node('h2','','Режимы игры'));
 const modeGrid=node('div','la-guide-grid');
 modeGrid.append(
  card('Возрождение','Королевская битва','До 50 героев сражаются на небольшой планете — каждый сам за себя или в командах. После гибели можно вернуться через 5 секунд. Побеждает игрок или команда с наибольшим числом устранений к завершению матча.',['Можно играть в одиночку, тройками или пятёрками.','Исследуй планету, собирай предметы и выбирай выгодные бои.']),
  card('Одна жизнь','Королевская битва','Правила похожи на «Возрождение», но погибший герой уже не возвращается. Побеждает последний выживший игрок или команда.',['Не вступай в каждый бой без необходимости.','Следи за безопасной областью и береги жизнь.']),
  card('Торнфрей','Серия испытаний','Восемь участников проходят шесть коротких раундов с разными задачами. За места начисляются снопы, а в финальном раунде награда за место удваивается. Побеждает тот, кто собрал больше снопов.',['Задачи раундов отличаются: выживание, сбор добычи, удержание Света и нанесение урона.','Снопы определяют победителя режима; очки рейтинга учитываются отдельно.']),
  card('Классика 5 на 5','Звёздный сад','Командная MOBA на трёх линиях. Уничтожайте вражеских миньонов и башни, помогайте союзникам и пробивайтесь к Святилищу противника.',['На линиях сражаются миньоны и герои.','Лесные существа дают командные преимущества.','Главная цель — разрушить вражеское Святилище.']),
  card('Рейтинг','Публичная очередь 5 на 5','Матч с подбором игроков. Если людей не хватает, свободные места занимают игровые боты. Результаты и игровые действия влияют на очки рейтинга и положение в таблице.',['Играйте активно до конца матча.','Очки за действия сохраняются по ходу игры; бездействие в конце может лишить итоговой награды.']),
  card('Своя комната','Матч с друзьями','Создай комнату и пригласи друзей по коду или ссылке. Это дружеская игра без рейтинга.',['Передай друзьям код комнаты.','Подходит для совместной игры и знакомства с героями.']),
  card('Практика','Тренировка против ботов','Полноценный матч 5 на 5 против ботов в тренировочном режиме. Используй его, чтобы освоить героя, способности и линии.',['Пробуй разные сборки и роли.','Тренировочный матч не считается рейтинговым.']),
  card('Академия ботов','Тактика и обучение','Создавай и настраивай собственных ботов, задавай им тактику, проверяй поведение в спаррингах и готовь к матчам. Это отдельный инструмент для тех, кто хочет экспериментировать с командной стратегией.')
 );
 modes.append(modeGrid);
 const flow=node('section','la-guide-section');flow.append(node('h2','','Как проходит матч'));
 const flowGrid=node('div','la-guide-grid');
 flowGrid.append(
  card('Выбор героя','Перед матчем','Выбери доступного героя и внимательно прочитай его описание. Роль подсказывает стиль игры: стойкость и защита, ближний бой, дальний урон или магические способности.'),
  card('Первые минуты','Освойся','Не беги один под вражескую башню. В классике держись своей линии, добивай миньонов последним ударом, набирай золото и изучай умения. В королевской битве оцени место высадки и ближайшие ресурсы.'),
  card('Развитие героя','Уровни и предметы','За опыт повышается уровень и открываются очки улучшения умений. Золото трать на предметы, которые усиливают героя. Если здоровье заканчивается, отступи и вернись на базу для восстановления.'),
  card('Командная игра','Помогай союзникам','Смотри на мини-карту, реагируй на опасность и не оставляй линию без причины. Башни опасны: в классике сначала дай своим миньонам принять их удары.'),
  card('Завершение','Проверь результат','После матча посмотри итог, заработанные очки, место в рейтинге и награды. В разных режимах условия победы отличаются — ориентируйся на цель выбранного режима.')
 );
 flow.append(flowGrid);
 const controls=node('section','la-guide-section');controls.append(node('h2','','Управление'));
 const controlGrid=node('div','la-guide-controls');
 controlGrid.append(
  (()=>{const c=node('div','la-guide-control');c.innerHTML='<strong>На компьютере</strong><br>Стрелки — перемещение героя<br>Q / W / E / R — умения<br>Shift + Q / W / E / R — улучшить умение<br>A — возвращение на базу<br>P — открыть магазин<br>Правая кнопка мыши — движение к точке';return c;})(),
  (()=>{const c=node('div','la-guide-control');c.innerHTML='<strong>На телефоне</strong><br>Левый виртуальный джойстик — движение<br>Кнопки справа — атака и умения<br>Нажми на умение, чтобы применить его; если доступно прицеливание, веди палец к цели.';return c;})()
 );controls.append(controlGrid);
 const rewards=node('section','la-guide-section');rewards.append(node('h2','','Рейтинг, Лавры и валюта'));
 const rewardGrid=node('div','la-guide-grid');
 rewardGrid.append(
  card('Очки рейтинга','Таблица лидеров','Это очки, по которым игроки занимают места в рейтинге. В классике они начисляются за игровые действия: добивания, устранения, помощь союзникам, башни и командные цели, а также за результат матча. В королевской битве и Торнфрее учитываются действия и итоговое место по правилам этих режимов.'),
  card('Лавры','Награда за матчи','В рейтинговом матче поражение приносит 5 Лавров, победа — 30. Первая победа за день даёт ещё 15 Лавров: всего 45. За игру должен отвечать сам игрок — управление ботом не считается игрой вручную. В нерейтинговом матче победная награда и ежедневный бонус не начисляются.'),
  card('Эмберы','Отдельная валюта','Эмберы и Лавры — разные валюты. Лавры зарабатываются в игре и используются для игровых покупок. Эмберы не являются наградой за обычный матч; не путай их с очками рейтинга.')
 );rewards.append(rewardGrid);
 const collection=node('section','la-guide-section');collection.append(node('h2','','Герои, облики и предметы'));
 const collectionGrid=node('div','la-guide-grid');
 collectionGrid.append(
  card('Герои','Коллекция','В разделе героев смотри роли, способности и описания. Часть героев доступна сразу, остальных можно открыть за Лавры или получить в рамках действующей ротации, если она доступна.'),
  card('Облики','Внешний вид','Купленные облики хранятся в инвентаре. Надетый облик автоматически используется в поддерживаемых режимах. Закрытый облик нельзя выбрать до получения.'),
  card('Аксессуары','Украшения героя','Купленные рамки и аксессуары находятся в инвентаре. Надевай и снимай предметы там; одновременно можно использовать не более одного предмета в каждой категории.')
 );collection.append(collectionGrid);
 const note=node('div','la-guide-note','Совет новичку: начни с практики или «Возрождения», выбери одного героя и освой его основные умения. Не гонись за каждым боем — выполняй цель режима, смотри на карту и помогай команде.');
 wrap.append(head,lead,steps,modes,flow,controls,rewards,collection,note);root.append(wrap);container.append(root);
 function close():void{root.remove();}
 return close;
}
