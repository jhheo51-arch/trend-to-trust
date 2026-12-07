import test from 'node:test';
import assert from 'node:assert/strict';
import {openCopyReview} from '../analytics/copy-review.mjs';
import worker from '../analytics/worker.mjs';

test('버전별 고유 단계 집계, 건너뛴 입력 제외, 판단 스냅샷과 재시도',async()=>{
  const db=openCopyReview(':memory:');
  try{
    for(const pair of ['17','78','17','18']) db.record(false,pair);
    db.record(true,'17');
    const {rows,source}=await db.report();
    assert.deepEqual(rows.map(r=>[r.version,r.reached,r.started]),[['original',2,1],['revised',1,0]]);
    const choice={source,rows,choice:'revised',reason:'질문이 구체적입니다.',id:crypto.randomUUID()};
    await db.save(choice);db.record(true,'78');await db.save(choice);
    const {decisions}=await db.report();
    assert.equal(decisions.length,1);assert.equal(decisions[0].snapshot[1].started,0);
    await assert.rejects(db.save({...choice,id:crypto.randomUUID()}));
  }finally{db.close();}
});

test('운영 집계 조회에는 토큰이 필요하고 수정 후 단계는 별도 테이블에 기록한다',async()=>{
  assert.equal((await worker.fetch(new Request('https://local/copy-summary'),{})).status,403);
  let statement;
  const DB={prepare(sql){statement=sql;return{bind(){return{run:async()=>{}}}}}};
  const response=await worker.fetch(new Request('https://local/step/revised',{method:'POST',headers:{Origin:'https://jhheo51-arch.github.io','Content-Length':'2'},body:'78'}),{DB});
  assert.equal(response.status,204);assert.match(statement,/INSERT INTO revised_transitions/);
});
