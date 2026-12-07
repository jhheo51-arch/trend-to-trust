CREATE TABLE IF NOT EXISTS transitions (
  previous INTEGER NOT NULL,
  reached INTEGER NOT NULL,
  visits INTEGER NOT NULL,
  PRIMARY KEY (previous, reached)
);
CREATE VIEW IF NOT EXISTS funnel_summary AS
WITH stages(id, label) AS (VALUES
  (0,'캠페인 열기'), (1,'카드 1'), (2,'카드 2'), (3,'카드 3'),
  (4,'카드 4'), (5,'카드 5'), (6,'마지막 카드'), (7,'이유 입력'), (8,'내려받기 요청')
), counts AS (
  SELECT id, label,
    COALESCE((SELECT SUM(visits) FROM transitions WHERE reached=id),0) AS arrivals,
    COALESCE((SELECT SUM(visits) FROM transitions WHERE previous=id),0) AS departures
  FROM stages
)
SELECT id AS 순서, label AS 단계, arrivals AS 도달,
       arrivals-departures AS 마지막으로_관측된_열람,
       CASE WHEN id < 8 AND arrivals>0 THEN ROUND(100.0*(arrivals-departures)/arrivals,1) END AS 미진행률_퍼센트
FROM counts ORDER BY id;
