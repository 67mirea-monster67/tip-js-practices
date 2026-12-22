\set ON_ERROR_STOP on
BEGIN;
INSERT INTO categories(name) VALUES ('КР5 — откат') RETURNING id \gset
SELECT count(*) AS inside_transaction FROM categories WHERE id = :id;
\set ON_ERROR_STOP off
INSERT INTO tasks(title, priority, category_id)
VALUES ('КР5', 'invalid', :id);
\set ON_ERROR_STOP on
ROLLBACK;
SELECT count(*) AS after_rollback FROM categories WHERE id = :id;
