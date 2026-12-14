'use strict';
// Order is persistent: keep legacy track indices 0 and 1, append new entries.
const library=[
 ['monkeys','Monkeys Spinning Monkeys',0,'Kevin MacLeod','incompetech','USUAN1400011'],
 ['shining','シャイニングスター',1,'魔王魂 / 詩歩','魔王魂','14_shining_star'],
 ['numbers','12345',1,'魔王魂 / Mary','魔王魂','19_12345'],
 ['glocken','おどれグロッケンシュピール',0,'しゃろう','OpenTracks',8662],
 ['sheep','極東の羊、テレキャスターと踊る',1,'しゃろう','OpenTracks',13138],
 ['cat','野良猫は宇宙を目指した',1,'しゃろう','OpenTracks',2862],
 ['burning','Burning Heart',2,'魔王魂 / KEI','魔王魂','08_burning_heart'],
 ['summer','SUMMER TRIANGLE',1,'しゃろう','OpenTracks',12983],
 ['lemon','しゅわしゅわハニーレモン350ml',0,'しゃろう','OpenTracks',14621],
 ['canary','カナリアスキップ',1,'まんぼう二等兵','OpenTracks',7312],
 ['electro','Electrodoodle',1,'Kevin MacLeod','incompetech','USUAN1200079'],
 ['turkish','トルコ行進曲',1,'モーツァルト','クラシック','mozart-turkish','ピアノ・ソナタ第11番 第3楽章（K.331）／ 演奏者不明'],
 ['cancan','天国と地獄',2,'オッフェンバック','クラシック','offenbach-cancan','序曲から「地獄のギャロップ」（カンカン）を抜粋 ／ Musopen'],
 ['dance','ハンガリー舞曲 第5番',2,'ブラームス','クラシック','brahms-hungarian-5','Strolling Strings of the United States Air Force Band'],
 ['bee','熊蜂の飛行',3,'リムスキー＝コルサコフ','クラシック','rimsky-bumblebee','Strolling Strings of the United States Air Force Band']
];
Object.assign(songs[0],{duration:210,artist:'Remastered',level:0});
Object.assign(songs[1],{duration:142,artist:'Slowed',level:1});
for(const [id,title,level,artist,source,code,description] of library){
 const data=arrangements[id];
 const packaged=source==='魔王魂'||source==='OpenTracks';
 const url={
   'incompetech':'https://incompetech.com/music/royalty-free/index.html?isrc='+code,
   '魔王魂':'https://maou.audio/'+code+'/',
   'OpenTracks':'https://opentracks.com/bgm/detail/'+code,
   'クラシック':'https://www.haradaeigo.com/classicalmusic/pieces/'+code+'/'
 }[source];
 songs.push({...data,id,title,artist,level,packaged,source,url,description,beat:60/data.bpm,file:'sound/'+id+(packaged?'.km':'.mp3')});
}
function formatTime(seconds){
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
function setLevels(group,track,selected){
 const count=track.charts?.length||3;
 group.classList.toggle('four',count===4);
 Array.from(group.children).forEach((el,i)=>{
   el.hidden=i>=count;el.setAttribute('aria-pressed',i===selected);
 })
}
async function unpack(data){
 const keyBytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('けんちゃんミュージック / music asset v1'));
 const key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['decrypt']);
 return crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(data,4,12)},key,new Uint8Array(data,16))
}
function make(tag,className,label){
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(label)el.textContent=label;
 return el
}
function linkTo(label,href){
 const a=make('a','',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a
}
function showCredits(){
 const list=$('creditList');list.replaceChildren();
 for(const source of ['魔王魂','OpenTracks','incompetech','クラシック']){
   list.append(make('h3','',source==='クラシック'?'クラシック ／ 原田英語':source));
   if(source==='魔王魂')list.append(make('p','','音楽：魔王魂　作曲：森田交一'));
   for(const t of songs.filter(t=>t.source===source)){
     const row=make('div','credit');
     row.append(linkTo(t.title+' ↗',t.url),make('span','',source==='魔王魂'?'歌：'+t.artist.split(' / ')[1]:t.artist));
     if(t.description)row.append(make('small','',t.description+' ／ '+(t.id==='cancan'?'CC0':'Public Domain')));
     list.append(row)
   }
   if(source==='incompetech'){
     list.append(make('p','','Both tracks by Kevin MacLeod (incompetech.com). Music unchanged. Licensed under '),linkTo('Creative Commons Attribution 4.0 International','https://creativecommons.org/licenses/by/4.0/'))
   }else if(source==='OpenTracks'||source==='魔王魂'){
     list.append(linkTo('利用条件 ↗',source==='魔王魂'?'https://maou.audio/rule/':'https://opentracks.com/help/articles/game_trpg/'))
   }
 }
 dialog('credits');list.scrollTop=0;
}
function filterSongs(l){
 const list=$('songList');list.replaceChildren();
 document.querySelectorAll('#filters button').forEach((b,k)=>b.setAttribute('aria-pressed',k===l+1));
 let selected;
 songs.forEach((track,i)=>{
   if(l!==-1&&l!==track.level)return;
   const b=make('button','entry');b.dataset.song=i;b.dataset.lv=track.level;
   b.setAttribute('aria-pressed',i===prefs.song);
   const info=make('span','nameBlock');
   info.append(make('strong','',track.title),make('small','',track.artist+'　·　'+formatTime(track.duration)));
   b.append(make('span','num',i===prefs.song?'✓':String(i+1).padStart(2,'0')),info,make('span','tag',levels[track.level]));
   b.onclick=()=>{selectSong(i,track.level);dialog(null)};
   if(i===prefs.song)selected=b;
   list.append(b)
 });
 list.scrollTop=0;
 if(selected)list.scrollTop=Math.max(0,selected.offsetTop-(list.clientHeight-selected.clientHeight)/2)
}
function initPicker(){
 const picker=$('rankSong');
 songs.forEach((s,i)=>picker.add(new Option(s.title,i)));
 ['全曲',...levels].forEach((label,i)=>{
   const b=make('button','',label);b.dataset.lv=i-1;b.onclick=()=>filterSongs(i-1);$('filters').append(b)
 });
 $('choose').onclick=()=>{dialog('picker');filterSongs(-1)};
 $('creditsBtn').onclick=showCredits;
 $('backPicker').onclick=()=>dialog('picker');
 $('songCount').textContent='全'+songs.length+'曲'
}
