import {
  api,
  createTicket,
  hasIntegrationEnv,
  login,
  patchTicket,
} from '../helpers/api.js';

const describeIntegration = hasIntegrationEnv() ? describe : describe.skip;

describeIntegration('State machine API integration', () => {
  let adminToken;

  beforeAll(async () => {
    adminToken = await login('admin@test.com', 'password123');
  });

  it('OPEN → IN_PROGRESS succeeds', async () => {
    const ticket = await createTicket(adminToken);
    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'IN_PROGRESS',
    });

    expect(status).toBe(200);
    expect(data.status).toBe('IN_PROGRESS');
  });

  it('OPEN → CANCELLED succeeds', async () => {
    const ticket = await createTicket(adminToken);
    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'CANCELLED',
    });

    expect(status).toBe(200);
    expect(data.status).toBe('CANCELLED');
  });

  it('IN_PROGRESS → RESOLVED succeeds', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'RESOLVED',
    });

    expect(status).toBe(200);
    expect(data.status).toBe('RESOLVED');
  });

  it('IN_PROGRESS → CANCELLED succeeds', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'CANCELLED',
    });

    expect(status).toBe(200);
    expect(data.status).toBe('CANCELLED');
  });

  it('RESOLVED → CLOSED succeeds', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });
    await patchTicket(adminToken, ticket.id, { status: 'RESOLVED' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'CLOSED',
    });

    expect(status).toBe(200);
    expect(data.status).toBe('CLOSED');
  });

  it('full valid lifecycle OPEN → IN_PROGRESS → RESOLVED → CLOSED', async () => {
    const ticket = await createTicket(adminToken);

    const step1 = await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });
    expect(step1.status).toBe(200);

    const step2 = await patchTicket(adminToken, ticket.id, { status: 'RESOLVED' });
    expect(step2.status).toBe(200);

    const step3 = await patchTicket(adminToken, ticket.id, { status: 'CLOSED' });
    expect(step3.status).toBe(200);
    expect(step3.data.status).toBe('CLOSED');
  });

  it('OPEN → CLOSED is rejected with 400', async () => {
    const ticket = await createTicket(adminToken);
    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'CLOSED',
    });

    expect(status).toBe(400);
    expect(data.error).toMatch(/Invalid status transition/);
  });

  it('OPEN → RESOLVED is rejected with 400', async () => {
    const ticket = await createTicket(adminToken);
    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'RESOLVED',
    });

    expect(status).toBe(400);
    expect(data.error).toMatch(/Invalid status transition/);
  });

  it('RESOLVED → OPEN is rejected with 400', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });
    await patchTicket(adminToken, ticket.id, { status: 'RESOLVED' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'OPEN',
    });

    expect(status).toBe(400);
    expect(data.error).toMatch(/Invalid status transition/);
  });

  it('CLOSED → any status is rejected with 400', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'IN_PROGRESS' });
    await patchTicket(adminToken, ticket.id, { status: 'RESOLVED' });
    await patchTicket(adminToken, ticket.id, { status: 'CLOSED' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'OPEN',
    });

    expect(status).toBe(400);
    expect(data.error).toMatch(/Invalid status transition/);
  });

  it('CANCELLED → any status is rejected with 400', async () => {
    const ticket = await createTicket(adminToken);
    await patchTicket(adminToken, ticket.id, { status: 'CANCELLED' });

    const { status, data } = await patchTicket(adminToken, ticket.id, {
      status: 'IN_PROGRESS',
    });

    expect(status).toBe(400);
    expect(data.error).toMatch(/Invalid status transition/);
  });
});
