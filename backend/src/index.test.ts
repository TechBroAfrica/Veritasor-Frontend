import request from 'supertest';
import app from './index'; // Assuming the Express app is exported from index.ts

describe('POST /api/streams', () => {
  // Assuming the server sets up a test database or in-memory for tests
  // You may need to add setup/teardown for database isolation

  it('should create a stream with valid payload and record created event', async () => {
    const validPayload = {
      sender: 'GA1234567890123456789012345678901234567890123456789012345678901234', // Mock Stellar account
      recipient: 'GB1234567890123456789012345678901234567890123456789012345678901234',
      assetCode: 'USDC',
      totalAmount: 1000,
      durationSeconds: 3600,
      startAt: Math.floor(Date.now() / 1000) + 60 // Optional, start in future
    };

    const response = await request(app)
      .post('/api/streams')
      .send(validPayload)
      .expect(201);

    expect(response.body).toHaveProperty('data');
    const stream = response.body.data;
    expect(stream).toHaveProperty('id');
    expect(stream).toHaveProperty('progress'); // Computed progress field
    expect(stream.sender).toBe(validPayload.sender);
    expect(stream.recipient).toBe(validPayload.recipient);
    expect(stream.assetCode).toBe(validPayload.assetCode);
    expect(stream.totalAmount).toBe(validPayload.totalAmount);
    expect(stream.durationSeconds).toBe(validPayload.durationSeconds);

    // Verify created event in history
    const historyResponse = await request(app)
      .get(`/api/streams/${stream.id}/history`)
      .expect(200);

    expect(historyResponse.body).toHaveProperty('data');
    const events = historyResponse.body.data;
    expect(events.length).toBeGreaterThan(0);
    const createdEvent = events.find((e: any) => e.eventType === 'created');
    expect(createdEvent).toBeDefined();
    expect(createdEvent.streamId).toBe(stream.id);
    expect(createdEvent.amount).toBe(validPayload.totalAmount);
  });

  it('should return 400 for missing sender', async () => {
    const payload = {
      recipient: 'GB1234567890123456789012345678901234567890123456789012345678901234',
      assetCode: 'USDC',
      totalAmount: 1000,
      durationSeconds: 3600
    };

    const response = await request(app)
      .post('/api/streams')
      .send(payload)
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('sender'); // Field-level error
  });

  it('should return 400 for durationSeconds less than 60', async () => {
    const payload = {
      sender: 'GA1234567890123456789012345678901234567890123456789012345678901234',
      recipient: 'GB1234567890123456789012345678901234567890123456789012345678901234',
      assetCode: 'USDC',
      totalAmount: 1000,
      durationSeconds: 30
    };

    const response = await request(app)
      .post('/api/streams')
      .send(payload)
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('durationSeconds must be at least 60');
  });

  it('should return 400 for unknown assetCode', async () => {
    const payload = {
      sender: 'GA1234567890123456789012345678901234567890123456789012345678901234',
      recipient: 'GB1234567890123456789012345678901234567890123456789012345678901234',
      assetCode: 'UNKNOWN',
      totalAmount: 1000,
      durationSeconds: 3600
    };

    const response = await request(app)
      .post('/api/streams')
      .send(payload)
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('assetCode not allowed');
  });

  it('should return 400 for totalAmount less than or equal to 0', async () => {
    const payload = {
      sender: 'GA1234567890123456789012345678901234567890123456789012345678901234',
      recipient: 'GB1234567890123456789012345678901234567890123456789012345678901234',
      assetCode: 'USDC',
      totalAmount: 0,
      durationSeconds: 3600
    };

    const response = await request(app)
      .post('/api/streams')
      .send(payload)
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('totalAmount must be positive');
  });
});