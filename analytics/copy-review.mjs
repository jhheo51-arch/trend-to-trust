import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const reportURL = 'https://trend-to-trust-funnel.jhheo5163.workers.dev/copy-summary';

export function openCopyReview(file, token) {
  const db = new DatabaseSync(file);
  db.exec(schema);
  db.exec(`CREATE TABLE IF NOT EXISTS copy_decisions (
    id TEXT PRIMARY KEY, source TEXT NOT NULL, choice TEXT NOT NULL, reason TEXT NOT NULL,
    snapshot TEXT NOT NULL, saved TEXT NOT NULL)`);
  const source = token ? '운영 D1' : '로컬 시험';
  function record(revised, pair) {
    if (!/^[0-8][1-9]$/.test(pair) || pair[0]>=pair[1] || (pair[0]==='0' && pair!=='01')) throw Error('잘못된 단계입니다.');
    const table = revised ? 'revised_transitions' : 'transitions';
    db.prepare(`INSERT INTO ${table} VALUES(?,?,1) ON CONFLICT(previous,reached) DO UPDATE SET visits=visits+1`).run(Number(pair[0])-1, Number(pair[1])-1);
  }
  async function counts() {
    if (!token) return db.prepare('SELECT * FROM copy_summary ORDER BY version').all();
    const response = await fetch(reportURL, {headers: {Authorization: 'Bearer '+token},signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('운영 집계를 읽을 수 없습니다. 연결 및 조회 권한을 확인하세요.');
    return response.json();
  }
  async function report() {
    const rows = await counts();
    if (!Array.isArray(rows) || rows.length!==2 || !['original','revised'].every(v=>rows.some(r=>r.version===v && Number.isSafeInteger(r.started) && Number.isSafeInteger(r.reached) && r.started>=0 && r.started<=r.reached))) throw Error('집계 수치가 일치하지 않습니다.');
    const decisions=db.prepare('SELECT choice,reason,snapshot,saved FROM copy_decisions WHERE source=? ORDER BY rowid DESC').all(source);
    return {source, rows, decisions:decisions.map(d=>({...d,snapshot:JSON.parse(d.snapshot)}))};
  }
  async function save(input) {
    if (!['original','revised'].includes(input.choice) || typeof input.reason!=='string' || !input.reason.trim() || input.reason.length>500 || !/^[a-f0-9-]{36}$/.test(input.id)) throw Error('유지할 문구와 500자 이내의 이유를 입력하세요.');
    const prior=db.prepare('SELECT * FROM copy_decisions WHERE id=?').get(input.id);
    const same = prior && prior.source===source && prior.choice===input.choice && prior.reason===input.reason.trim() && prior.snapshot===JSON.stringify(input.rows);
    if (same) return;
    const current=await report();
    if (prior || input.source!==source || !current.rows.every((r,i)=>r.version===input.rows?.[i]?.version && r.started===input.rows[i].started && r.reached===input.rows[i].reached)) throw Error('집계가 바뀌었습니다. 새로 확인한 뒤 저장하세요.');
    db.prepare('INSERT INTO copy_decisions VALUES(?,?,?,?,?,?)').run(input.id,source,input.choice,input.reason.trim(),JSON.stringify(current.rows),new Date().toISOString());
  }
  return {record, report, save, close:()=>db.close()};
}
