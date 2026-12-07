import assert from "node:assert/strict";
import test from "node:test";
import worker from "../analytics/worker.mjs";

const origin = "https://jhheo51-arch.github.io";
function post(body, from = origin) {
  return new Request("https://example.org/step", {
    method: "POST", body,
    headers: { Origin: from, "Content-Length": String(Buffer.byteLength(body)) }
  });
}

test("집계에는 허용한 단계 쌍의 숫자만 전달한다", async () => {
  const stored = [];
  const DB = { prepare: () => ({ bind: (...values) => ({
    run: async () => stored.push(values)
  }) }) };
  for (const body of ["01", "17", "78", "89"]) {
    assert.equal((await worker.fetch(post(body), { DB })).status, 204);
  }
  assert.deepEqual(stored, [[-1, 0], [0, 6], [6, 7], [7, 8]]);
  for (const body of ["02", "88", "91", "지출 이유", "1x", "01\n"]) {
    assert.equal((await worker.fetch(post(body), {})).status, 400);
  }
  assert.equal((await worker.fetch(post("01", "https://example.org"), {})).status, 403);
});
