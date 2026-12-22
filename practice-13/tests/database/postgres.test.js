import assert from 'node:assert/strict';
import test from 'node:test';
import { createPool } from '../../src/db.js';
import { createPostgresStore } from '../../src/store.js';

test('CRUD работает на отдельной учебной базе PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется локальный DATABASE_URL.');

  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  try {
    assert.equal(await store.ping(), true);
    await store.reset();
    assert.equal((await store.listTasks()).length, 12);

    const created = await store.createTask({
      title: 'Проверка качества',
      priority: 'high',
      categoryId: 2,
    });
    assert.ok(created.id > 34);
    assert.deepEqual(await store.getTask(created.id), created);

    const updated = await store.updateTask(created.id, { completed: true });
    assert.equal(updated.completed, true);
    assert.equal(await store.deleteTask(created.id), true);
    assert.equal(await store.getTask(created.id), null);
  } finally {
    try {
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

test('POST /api/tasks сохраняет задачу в PostgreSQL', async (t) => {
  assert.ok(process.env.DATABASE_URL?.trim(), 'DATABASE_URL');
  const pool = createPool(process.env.DATABASE_URL);
  t.after(() => pool.end());
  const store = createPostgresStore(pool);
  const api = await startServer(createApp({ store }));
  t.after(() => api.close());
  const task = { title: 'Проверка API', priority: 'high', categoryId: 2 };
  const { response, body } = await request(api.origin, '/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  assert.equal(response.status, 201);
  const id = body.data.id;
  try {
    const result = await pool.query(
      'SELECT title, priority, category_id AS "categoryId" FROM tasks WHERE id=$1',
      [id],
    );
    assert.deepEqual(result.rows, [task]);
  } finally {
    await store.deleteTask(id);
  }
});
