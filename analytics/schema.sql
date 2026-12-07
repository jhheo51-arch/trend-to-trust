CREATE TABLE IF NOT EXISTS transitions (
  previous INTEGER NOT NULL,
  reached INTEGER NOT NULL,
  visits INTEGER NOT NULL,
  PRIMARY KEY (previous, reached)
);
CREATE TABLE IF NOT EXISTS revised_transitions (
  previous INTEGER NOT NULL, reached INTEGER NOT NULL, visits INTEGER NOT NULL,
  PRIMARY KEY (previous, reached)
);
CREATE VIEW IF NOT EXISTS copy_summary AS
SELECT 'original' AS version,
  COALESCE(SUM(CASE WHEN reached=6 THEN visits ELSE 0 END),0) AS reached,
  COALESCE(SUM(CASE WHEN previous=6 AND reached=7 THEN visits ELSE 0 END),0) AS started
FROM transitions
UNION ALL
SELECT 'revised',
  COALESCE(SUM(CASE WHEN reached=6 THEN visits ELSE 0 END),0),
  COALESCE(SUM(CASE WHEN previous=6 AND reached=7 THEN visits ELSE 0 END),0)
FROM revised_transitions;
DROP VIEW IF EXISTS funnel_summary;
CREATE VIEW funnel_summary AS
WITH stages(id, label) AS (VALUES
  (0,'캠페인 열기'), (1,'카드 1'), (2,'카드 2'), (3,'카드 3'),
  (4,'카드 4'), (5,'카드 5'), (6,'마지막 카드'), (7,'이유 입력'), (8,'내려받기 요청')
), all_steps AS (SELECT * FROM transitions UNION ALL SELECT * FROM revised_transitions), counts AS (
  SELECT id, label,
    COALESCE((SELECT SUM(visits) FROM all_steps WHERE reached=id),0) AS arrivals,
    COALESCE((SELECT SUM(visits) FROM all_steps WHERE previous=id),0) AS departures
  FROM stages
)
SELECT id AS 순서, label AS 단계, arrivals AS 도달,
       arrivals-departures AS 마지막으로_관측된_열람,
       CASE WHEN id < 8 AND arrivals>0 THEN ROUND(100.0*(arrivals-departures)/arrivals,1) END AS 미진행률_퍼센트
FROM counts ORDER BY id;
