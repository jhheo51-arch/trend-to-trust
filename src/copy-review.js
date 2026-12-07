const copies = {
  original: ['수정 전', '쓴 돈을 보기 전에, 그날의 나부터. 이번 달의 숫자를 다음 달의 이해로.'],
  revised: ['수정 후', '최근 쓴 돈 한 건을 떠올려 보세요. 그날 왜 그 선택을 했나요?']
};
const el = id => document.getElementById(id);
const make = (tag, value) => Object.assign(document.createElement(tag), {textContent:value});
const rate = r => r.reached ? (100*r.started/r.reached).toFixed(1)+'%' : '산출 전';
let report, pending;
function display(data) {
  report=data;
  el('source').textContent=data.source+' 집계 / 버전별 누적 / 단위: 열람';
  el('cards').replaceChildren();
  for(const row of data.rows){
    const [title,copy]=copies[row.version];
    const card=document.createElement('article'), stats=document.createElement('dl');
    card.append(make('h2',title),make('blockquote',copy));
    for(const [label,value] of [['카드 도달',row.reached+'건'],['작성 시작',row.started+'건'],['작성 시작률',rate(row)]])
      stats.append(make('dt',label),make('dd',value));
    card.append(stats);el('cards').append(card);
  }
  el('history').replaceChildren();
  if(!data.decisions.length) el('history').append(make('li','저장한 판단이 없습니다.'));
  for(const d of data.decisions){
    const basis=d.snapshot.map(r=>copies[r.version][0]+' '+r.started+'/'+r.reached+'건 ('+rate(r)+')').join(', ');
    el('history').append(make('li',new Date(d.saved).toLocaleString('ko-KR')+' / '+copies[d.choice][0]+' 유지\n'+d.reason+'\n저장 당시 시작/도달: '+basis));
  }
}
async function request(options) {
  const response=await fetch('/api/copy-review',options);
  const data=await response.json();
  if(!response.ok) throw Error(data.error || '요청에 실패했습니다.');
  return data;
}
async function refresh(message=''){
  el('fields').disabled=true;el('refresh').disabled=true;
  try {display(await request());el('fields').disabled=false;el('status').textContent=message;}
  catch(error){el('status').textContent='집계를 확인하지 못했습니다. '+error.message;}
  finally {el('refresh').disabled=false;}
}
el('refresh').onclick=()=>refresh();
el('decision').onsubmit=async event=>{
  event.preventDefault();
  const reason=el('reason').value.trim();
  if(!reason){el('status').textContent='선택 이유를 입력하세요.';el('reason').focus();return;}
  const payload={source:report.source,rows:report.rows,choice:el('choice').value,reason};
  const signature=JSON.stringify(payload);
  if(pending?.signature!==signature) pending={signature,id:crypto.randomUUID()};
  el('fields').disabled=true;el('refresh').disabled=true;
  try{
    await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,id:pending.id})});
    pending=null;el('decision').reset();await refresh('선택과 이유를 저장했습니다.');
  }catch(error){el('status').textContent=error.message;el('fields').disabled=false;el('refresh').disabled=false;}
};
refresh();
