'use strict';
// Eighth-note positions within a bar. The first pickup is on beat two.
const songs=[
 {id:'macho',title:'ぶりぶりマッチョ２',file:'music.mp3',beat:60/114,zero:.307-60/114,bright:[[46,63],[92,138],[168,206]]},
 {id:'chess',title:'CHESS TYPE BEAT (Slowed)',file:'chess.mp3',beat:.53248,zero:.201,bright:[[19.34,36.38],[53.42,70.49],[87.5,121.6]]}
];
let song=songs[0];
const levels=['初級','中級','上級','超上級'];
const sections=[
// bar, beginner, standard, expert, repeating melody (left to right, lanes 1-4)
[0,  '26 26 26 26', '246 026 246 026', '2456 023456 24567 023456', '1232 4323'],
[4,  '26 26 26 246', '026 0246 026 0246', '02356 01246 02356 012467', '1324 2313'],
[8,  '02 26 02 26 02 02', '0246 0246 0246 0246 0246 02', '023456 023467 0234567 024567 023456 023', '1423 1324 1423 2314'],
[14, '26 26 26 26 26 26 026 04', '0246 0246 0246 0246 0246 0246 0246 04', '02346 01246 02346 012467 02346 01246 023456 014', '2143 2134 3241 3241'],
[22, '026 026 026 026 026 026 026 026', '0246 02467 0246 02346', '023456 0124567 023456 0123456', '1324 2313 4231 3242'],
[30, '06 02', '026 02', '0126 025', '4231'],
[32, '26 026 26 026', '0246 0246 0246 0246', '01246 012467 012456 012467', '1231 2434 1231 2434'],
[36, '026 026 026 26', '0246 0246 0246 02467', '0234567 01246 023456 012467', '2143 1423 3214 4132'],
[43, '04','0346','0134567','1234'],
[44, '26 026 26 026', '02467 0246 02467 0246', '0234567 012467 0234567 0123456', '1323 1424 2313 2414'],
[52, '026 026', '0246 02467','02346 0234567','4321 3241'],
[54, '026 026 26 26', '0246 0246 0246 02467', '023456 023456 024567 02346', '1423 1423 1243 2413'],
[62, '026 026 026 04', '0246 02467 0246 024', '023456 0123467 0234567 0245', '1234 1324 2314'],
[66, '26 26 26 26 26 26', '026 024 026 024 026 0246', '01246 0124 02456 0124 02456 01246', '2314 3241'],
[72, '26 2 26 2', '026 24 026 24', '0256 245 0256 2457', '1232 4323'],
[76, '26 26 026 06', '0246 0246 0246 026', '02346 02456 023456 026', '1324 1234 4231'],
[80, '026 026 026 26', '0246 02467 0246 0246', '0234567 012456 023456 012467', '1324 2313 4231 3242'],
[88, '26 26 026 026', '0246 0246 02467 0246', '02346 023456 0124567 023456', '1423 2314 1324 3124'],
[94, '026 02', '0246 02', '0246 012', '1234 32']
];
function buildChart(lvl){
  if(song.charts)return song.charts[lvl].map(n=>({time:Math.floor(n/4)/1000,lane:n%4}));
  if(song.id==='chess')return chessChart(lvl);
  const {zero:ZERO,beat:BEAT}=songs[0];
  let notes=[],phase=-1,idx=0;
  for(let bar=0;bar<96;bar++){
    if(sections[phase+1]?.[0]===bar){phase++;idx=0}
    const section=sections[phase], list=section[1+lvl].split(' '), melody=section[4].replace(/ /g,'');
    const rhythm=list[(bar-section[0])%list.length];
    for(const slot of rhythm){
      const time=ZERO+(bar*4+Number(slot)/2)*BEAT;
      let lane=Number(melody[idx++%melody.length])-1;
      const prev=notes[notes.length-1];
      if(prev && prev.lane===lane && time-prev.time<.55)lane=3-lane;
      if(lvl===2 && prev && time-prev.time<.35 && Math.floor(prev.lane/2)===Math.floor(lane/2))lane^=2;
      notes.push({time,lane});
    }
  }
  // Let the ending breathe. These guitar attacks fall outside the strict tempo.
  for(const [i,t] of [201.49,202.13,202.70,203.54,204.15,205.23].entries()){
    if(lvl===0 && i%2===0)continue;
    notes.push({time:t,lane:[2,1,0,2,3,1][i]});
  }
  return notes;
}

// Sixteenth-note offsets in hexadecimal. The piano break uses a different
// syncopation from the main riff. Bar 0 begins after four introductory kicks.
const chessParts=[
 [-1,'08','048c','048c','1234'],
 [0,'08 06a 08 06a','06ae 048c 036a 06ae','0368ae 0368ace 0368ae 0368ace','1324 1323 4213 4212'],
 [8,'06a 08 06a 048','036ae 06ae 036ae 048ce','0368ace 0368ae 0368ace 0368be','2431 2432 3142 3143'],
 [12,'048 06a 048 06a','06ae 036ae 048c 06ae','0268ace 0368ace 0268ace 0368be','1432 1342 4123 4213'],
 [16,'08','048c','0258ad','1234'],
 [17,'06a 08 06a 08','036a 06ae 048c 06ae','036ae 0368ae 0368be 0368ace','2314 3214 3241 2341'],
 [24,'06a 048 06a 08','06ae 036ae 06ae 048ce','0368ace 0368ae 0368ace 0368be','1423 1324 4132 4231'],
 [32,'2a 2a 2a 2a','25ad 27ae 25ad 27a','25adf 257ae 25adf 257a','1243 2134 4312 3421'],
 [38,'2a','25ad','258ad','4132'],
 [39,'08','048','048c','4123'],
 [40,'048 06a 08 06a','06ae 048ce 036ae 06ae','0368ae 0368ace 0368ae 0368ace','1324 1323 4213 4212'],
 [48,'06a 048 06a 048','036ae 06ae 036ae 048ce','0368ace 0368ae 0368ace 0368be','2431 2432 3142 3143'],
 [52,'048 06a 048 06a','06ae 036ae 048ce 06ae','0268ace 0368ace 0268ace 0368be','1432 1342 4123 4213'],
 [56,'08 08 08 08','048c 08c 048c 08c','0368ac 048ac 0368ac 048ac','1324 3142'],
 [60,'0 0 0','08 08 08','048c 048c 048','3241']
];
function chessChart(lvl){
 const chart=[];let k=-1,idx=0;
 for(let bar=-1;bar<=62;bar++){
   if(chessParts[k+1]?.[0]===bar){k++;idx=0}
   const part=chessParts[k],pattern=part[lvl+1].split(' '),path=part[4].replaceAll(' ','');
   // Reset phase at the recording's edits and the last piano passage.
   const start=bar<4 ? .201+(bar+1)*2.12992 :
     bar<32 ? 10.828+(bar-4)*2.12992 :
     bar<40 ? 70.472+(bar-32)*2.12992 :
     bar<56 ? 87.504+(bar-40)*2.12992 : 121.594+(bar-56)*2.12992;
   for(let s of pattern[(bar-part[0])%pattern.length]){
      const time=start+parseInt(s,16)*.13312;
      const prev=chart[chart.length-1];
      let lane=Number(path[idx++%path.length])-1;
      if(prev&&prev.lane===lane)lane=3-lane;
      if(prev&&time-prev.time<.33&&Math.floor(lane/2)===Math.floor(prev.lane/2))lane^=2;
      chart.push({time,lane});
   }
 }
 chart.push({time:136.495,lane:1});
 return chart;
}
