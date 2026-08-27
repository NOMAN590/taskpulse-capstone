const request = require('supertest');
const app = require('../app');

describe('TaskPulse Full-Stack API Test Suite', () => {
  let memberToken;
  let adminToken;
  let createdProjectId;
  let createdTaskId;

  test('1. Auth - Register regular member', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alex Member', email: 'alex@test.com', password: 'password123', role: 'member' });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    memberToken = res.body.token;
  });

  test('2. Auth - Register admin user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sam Admin', email: 'admin@test.com', password: 'adminpassword', role: 'admin' });
    expect(res.statusCode).toBe(201);
    adminToken = res.body.token;
  });

  test('3. Auth - Reject registration with missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'incomplete@test.com' });
    expect(res.statusCode).toBe(400);
  });

  test('4. Auth - Login successfully', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@test.com', password: 'password123' });
    expect(res.statusCode).toBe(200);
  });

  test('5. Protected Route - Block project access without token', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.statusCode).toBe(401);
  });

  test('6. Projects - Create new project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'TaskPulse MVP Launch', description: 'Capstone milestone' });
    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('TaskPulse MVP Launch');
    createdProjectId = res.body.id;
  });

  test('7. Tasks - Add task to created project', async () => {
    const res = await request(app)
      .post(`/api/projects/${createdProjectId}/tasks`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Set up Vite React frontend' });
    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('Set up Vite React frontend');
    createdTaskId = res.body.id;
  });

  test('8. Tasks - Update task status to in_progress', async () => {
    const res = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'in_progress' });
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('in_progress');
  });

  test('9. Permissions - Deny regular member from deleting project', async () => {
    const res = await request(app)
      .delete(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(res.statusCode).toBe(403);
  });

  test('10. Permissions - Allow admin to delete project', async () => {
    const res = await request(app)
      .delete(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
  });
});