import { describe, test, expect } from 'bun:test';
import request from 'supertest';
import app from '@app';

describe('Health Check', () => {
  test('GET /health should return health status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('uptime');
  });
});