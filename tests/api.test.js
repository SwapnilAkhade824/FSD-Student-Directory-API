const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const { connectDB } = require('../config/db');
const Student = require('../models/Student');

async function runTests() {
  let mongod;
  let server;
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`PASS  ${name}`);
      passed += 1;
    } catch (err) {
      console.error(`FAIL  ${name}`);
      console.error(err);
      failed += 1;
    }
  }

  try {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri('student_directory_test'));
    await Student.init();

    server = await new Promise((resolve) => {
      const instance = app.listen(0, () => resolve(instance));
    });

    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    let createdId = '';

    await test('GET /health returns 200 and connected status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.deepEqual(body, { status: 'ok', db: 'connected' });
    });

    await test('POST /api/students creates a student with 201', async () => {
      const res = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Rahul Sharma',
          dept: 'cse',
          year: 3,
          email: 'Rahul.Sharma@example.edu',
          prn: '202401110099',
        }),
      });
      const body = await res.json();
      assert.equal(res.status, 201);
      assert.equal(body.message, 'Student created successfully');
      assert.ok(body.data._id);
      assert.equal(body.data.dept, 'CSE');
      assert.equal(body.data.email, 'rahul.sharma@example.edu');
      assert.ok(body.data.createdAt);
      assert.ok(body.data.updatedAt);
      createdId = body.data._id;
    });

    await test('POST /api/students returns 409 on duplicate email or prn', async () => {
      const res = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Duplicate User',
          dept: 'IT',
          year: 2,
          email: 'rahul.sharma@example.edu',
        }),
      });
      const body = await res.json();
      assert.equal(res.status, 409);
      assert.equal(body.error, 'Conflict');
    });

    await test('POST /api/students allows multiple students without optional email/prn', async () => {
      const first = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Amit Verma', dept: 'IT', year: 2 }),
      });
      const second = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Sneha Kulkarni', dept: 'CSE', year: 1, email: '', prn: null }),
      });
      assert.equal(first.status, 201);
      assert.equal(second.status, 201);
    });

    await test('POST /api/students returns 400 with field details on validation failure', async () => {
      const res = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'A', dept: 'CIVIL', year: 7 }),
      });
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.error, 'Validation Error');
      assert.ok(body.details.name);
      assert.ok(body.details.dept);
      assert.ok(body.details.year);
    });

    await test('POST /api/students returns 400 on malformed JSON body', async () => {
      const res = await fetch(`${baseUrl}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"name": "Broken JSON"',
      });
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.message, 'Malformed JSON payload');
    });

    await test('GET /api/students returns all students with 200', async () => {
      const res = await fetch(`${baseUrl}/api/students`);
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.count, 3);
      assert.equal(body.data.length, 3);
    });

    await test('GET /api/students?dept=CSE filters by department', async () => {
      const res = await fetch(`${baseUrl}/api/students?dept=cse`);
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.count, 2);
      assert.ok(body.data.every((s) => s.dept === 'CSE'));
    });

    await test('GET /api/students/:id returns matching student with 200', async () => {
      const res = await fetch(`${baseUrl}/api/students/${createdId}`);
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.data._id, createdId);
      assert.equal(body.data.name, 'Rahul Sharma');
    });

    await test('GET /api/students/:id returns 400 on invalid ObjectId (CastError)', async () => {
      const res = await fetch(`${baseUrl}/api/students/invalid-id-123`);
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.error, 'Bad Request');
    });

    await test('GET /api/students/:id returns 404 for non-existent ObjectId', async () => {
      const res = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`);
      const body = await res.json();
      assert.equal(res.status, 404);
      assert.equal(body.message, 'Student not found');
    });

    await test('PUT /api/students/:id updates student with 200', async () => {
      const res = await fetch(`${baseUrl}/api/students/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Rahul Patil', dept: 'AIDS', year: 4 }),
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.data.name, 'Rahul Patil');
      assert.equal(body.data.dept, 'AIDS');
      assert.equal(body.data.year, 4);
    });

    await test('PUT /api/students/:id enforces schema validators (400)', async () => {
      const res = await fetch(`${baseUrl}/api/students/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: 9 }),
      });
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.error, 'Validation Error');
      assert.ok(body.details.year);
    });

    await test('PUT /api/students/:id returns 404 for non-existent ObjectId', async () => {
      const res = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Nobody' }),
      });
      assert.equal(res.status, 404);
    });

    await test('DELETE /api/students/:id deletes student with 200', async () => {
      const res = await fetch(`${baseUrl}/api/students/${createdId}`, {
        method: 'DELETE',
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.data._id, createdId);
    });

    await test('GET /api/students/:id returns 404 after deletion', async () => {
      const res = await fetch(`${baseUrl}/api/students/${createdId}`);
      assert.equal(res.status, 404);
    });

    await test('GET /api/does-not-exist triggers catch-all 404 route', async () => {
      const res = await fetch(`${baseUrl}/api/does-not-exist`);
      const body = await res.json();
      assert.equal(res.status, 404);
      assert.equal(body.error, 'Not Found');
    });

    console.log(`\nTest summary: ${passed} passed, ${failed} failed`);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    if (mongod) {
      await mongod.stop();
    }
  }

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
