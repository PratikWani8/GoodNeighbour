import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = await (await import('mongoose')).default.connection.db?.collections();
  if (collections) {
    for (const col of collections) {
      await col.deleteMany({});
    }
  }
});

describe('GoodNeighbour Backend API & End-to-End Workflows', () => {
  it('completes full auth, request creation, matching, application, atomic accept, completion, and review flow', async () => {
    // 1. Register citizen requester
    const citizenReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Citizen',
      email: 'aarav@test.local',
      password: 'Password123!',
      role: 'Citizen',
      coordinates: [72.8777, 19.076],
      areaName: 'Oakridge',
    });
    expect(citizenReg.status).toBe(201);
    expect(citizenReg.body.accessToken).toBeDefined();
    const citizenToken = citizenReg.body.accessToken as string;

    // 2. Register two volunteers
    const vol1Reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Priya Tutor',
      email: 'priya@test.local',
      password: 'Password123!',
      role: 'Volunteer',
      skills: ['Mathematics', 'Algebra'],
      languages: ['English', 'Hindi'],
      coordinates: [72.879, 19.077],
    });
    expect(vol1Reg.status).toBe(201);
    const vol1Token = vol1Reg.body.accessToken as string;

    const vol2Reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Daniel Helper',
      email: 'daniel@test.local',
      password: 'Password123!',
      role: 'Volunteer',
      skills: ['Mathematics'],
      languages: ['English'],
      coordinates: [72.878, 19.0762],
    });
    const vol2Token = vol2Reg.body.accessToken as string;

    // Ensure login works
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@test.local',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);

    // 3. Citizen creates help request
    const createReq = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        title: 'Grade 7 Algebra Help',
        description: 'Need someone patient to explain fractions and linear equations.',
        category: 'Education and Tutoring',
        urgency: 'medium',
        preferredDate: '2026-12-12',
        preferredTime: 'Afternoon',
        serviceRadiusKm: 5,
        requiredSkills: ['Mathematics', 'Algebra'],
        preferredLanguages: ['English', 'Hindi'],
      });
    expect(createReq.status).toBe(201);
    const requestId = createReq.body.request.id as string;

    // 4. Geospatial query returns the request within 3 km
    const geoRes = await request(app)
      .get('/api/v1/requests?distanceKm=3&lng=72.8777&lat=19.076')
      .set('Authorization', `Bearer ${vol1Token}`);
    expect(geoRes.status).toBe(200);
    expect(geoRes.body.requests.length).toBe(1);

    // 5. Run matching engine
    const matchRes = await request(app)
      .post(`/api/v1/requests/${requestId}/matches`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.matches.length).toBeGreaterThanOrEqual(1);
    expect(matchRes.body.matches[0].name).toBe('Priya Tutor');

    // 6. Both volunteers apply
    const app1 = await request(app)
      .post(`/api/v1/requests/${requestId}/applications`)
      .set('Authorization', `Bearer ${vol1Token}`)
      .send({ message: 'Happy to help on Saturday afternoon!' });
    expect(app1.status).toBe(201);
    const app1Id = app1.body.application._id as string;

    const app2 = await request(app)
      .post(`/api/v1/requests/${requestId}/applications`)
      .set('Authorization', `Bearer ${vol2Token}`)
      .send({ message: 'Can help too!' });
    expect(app2.status).toBe(201);
    const app2Id = app2.body.application._id as string;

    // Non-owner cannot accept application
    const forbiddenAccept = await request(app)
      .patch(`/api/v1/applications/${app1Id}/accept`)
      .set('Authorization', `Bearer ${vol1Token}`);
    expect(forbiddenAccept.status).toBe(403);

    // 7. Owner accepts app1; app2 cannot also be accepted
    const acceptRes = await request(app)
      .patch(`/api/v1/applications/${app1Id}/accept`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.request.status).toBe('Accepted');

    const doubleAccept = await request(app)
      .patch(`/api/v1/applications/${app2Id}/accept`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(doubleAccept.status).toBe(400);

    // 8. Progress to In Progress & Completed
    const progress1 = await request(app)
      .patch(`/api/v1/applications/${app1Id}/progress`)
      .set('Authorization', `Bearer ${vol1Token}`)
      .send({ status: 'In Progress' });
    expect(progress1.status).toBe(200);

    const progress2 = await request(app)
      .patch(`/api/v1/applications/${app1Id}/progress`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ status: 'Completed' });
    expect(progress2.status).toBe(200);
    expect(progress2.body.request.status).toBe('Completed');

    // 9. Submit review
    const reviewRes = await request(app)
      .post(`/api/v1/requests/${requestId}/reviews`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ rating: 5, comment: 'Priya explained everything clearly!' });
    expect(reviewRes.status).toBe(201);
  });

  it('enforces resource exchanges, event capacity, notification ownership, and admin role restrictions', async () => {
    const u1 = await request(app).post('/api/v1/auth/register').send({
      name: 'User One',
      email: 'u1@test.local',
      password: 'Password123!',
    });
    const u2 = await request(app).post('/api/v1/auth/register').send({
      name: 'User Two',
      email: 'u2@test.local',
      password: 'Password123!',
    });
    const u3 = await request(app).post('/api/v1/auth/register').send({
      name: 'User Three',
      email: 'u3@test.local',
      password: 'Password123!',
    });

    const t1 = u1.body.accessToken as string;
    const t2 = u2.body.accessToken as string;
    const t3 = u3.body.accessToken as string;

    // Resource exchange
    const resCreate = await request(app)
      .post('/api/v1/resources')
      .set('Authorization', `Bearer ${t1}`)
      .send({
        title: 'Cordless Drill',
        description: 'Great condition cordless drill for weekend projects',
        category: 'Tools',
        exchangeType: 'lend',
      });
    expect(resCreate.status).toBe(201);
    const resourceId = resCreate.body.resource.id as string;

    const reqItem = await request(app)
      .post(`/api/v1/resources/${resourceId}/requests`)
      .set('Authorization', `Bearer ${t2}`)
      .send({ message: 'Can I borrow this Saturday?' });
    expect(reqItem.status).toBe(201);
    const resReqId = reqItem.body.resourceRequest._id as string;

    const approveItem = await request(app)
      .patch(`/api/v1/resources/requests/${resReqId}`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ status: 'Approved' });
    expect(approveItem.status).toBe(200);
    expect(approveItem.body.resource.status).toBe('Reserved');

    // Event capacity enforcement (capacity = 1)
    const evCreate = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${t1}`)
      .send({
        title: 'Pocket Park Cleanup',
        description: 'Saturday morning community cleanup',
        category: 'Neighborhood Cleanup',
        date: '2026-12-20',
        startTime: '09:00',
        endTime: '11:00',
        capacity: 1,
      });
    expect(evCreate.status).toBe(201);
    const eventId = evCreate.body.event._id as string;

    const reg2 = await request(app)
      .post(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${t2}`);
    expect(reg2.status).toBe(200);

    const reg3 = await request(app)
      .post(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${t3}`);
    expect(reg3.status).toBe(400);
    expect(reg3.body.code).toBe('EVENT_FULL');

    // Notification permissions: t2 received resource notification? No, t1 received it from t2!
    const t1Notifs = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${t1}`);
    expect(t1Notifs.body.notifications.length).toBeGreaterThanOrEqual(1);
    const t1NotifId = t1Notifs.body.notifications[0]._id as string;

    // t2 cannot mark t1's notification as read
    const unauthorizedRead = await request(app)
      .patch(`/api/v1/notifications/${t1NotifId}/read`)
      .set('Authorization', `Bearer ${t2}`);
    expect(unauthorizedRead.status).toBe(404);

    // Admin restrictions
    const nonAdmin = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${t1}`);
    expect(nonAdmin.status).toBe(403);

    // Create actual admin and test admin endpoint
    const adminHash = await bcrypt.hash('AdminPass123!', 10);
    await User.create({
      name: 'Admin User',
      email: 'admin@test.local',
      passwordHash: adminHash,
      role: 'Admin/Moderator',
    });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@test.local',
      password: 'AdminPass123!',
    });
    const adminOverview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminLogin.body.accessToken}`);
    expect(adminOverview.status).toBe(200);
  });
});
