import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
});
after(() => server.close());

const api = await server.ssrLoadModule('/src/services/apiClient.js');
const authApi = await server.ssrLoadModule('/src/services/authApi.js');
const authService = await server.ssrLoadModule('/src/services/authService.js');
const dashboard = await server.ssrLoadModule('/src/services/dashboardService.js');
const courses = await server.ssrLoadModule('/src/services/coursesService.js');
const workshops = await server.ssrLoadModule('/src/services/workshopsService.js');
const points = await server.ssrLoadModule('/src/services/pointsService.js');
const sessions = await server.ssrLoadModule('/src/services/sessionsService.js');
const pointsApi = await server.ssrLoadModule('/src/services/pointsApi.js');
const eventsApi = await server.ssrLoadModule('/src/services/eventsApi.js');

const originalFetch = globalThis.fetch;
let captured;

function mockJson(payload, status = 200) {
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(payload === undefined ? null : JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
}

beforeEach(() => {
  captured = null;
  api.clearAccessToken();
});

after(() => {
  globalThis.fetch = originalFetch;
});

test('apiRequest attaches bearer token and resolves base URL', async () => {
  api.setAccessToken('token-123');
  mockJson({ hello: 'world' });
  const data = await api.apiGet('/api/example');
  assert.deepEqual(data, { hello: 'world' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/example');
  assert.equal(captured.options.headers.Authorization, 'Bearer token-123');
  assert.equal(captured.options.method, 'GET');
});

test('apiRequest sends form-urlencoded login payload', async () => {
  mockJson({ access_token: 'abc', token_type: 'bearer' }, 200);
  const token = await authApi.loginRequest('qa_user', 'p@ss word');
  assert.equal(token.access_token, 'abc');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/auth/login');
  assert.equal(captured.options.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.equal(captured.options.body, 'username=qa_user&password=p%40ss+word');
  assert.equal(captured.options.headers.Authorization, undefined);
});

test('apiRequest clears token on 401 and surfaces backend detail', async () => {
  api.setAccessToken('expired-token');
  mockJson({ detail: 'Could not validate credentials' }, 401);
  await assert.rejects(
    () => api.apiGet('/api/auth/me'),
    (error) => error instanceof api.ApiError && error.status === 401 && error.message === 'Could not validate credentials',
  );
  assert.equal(api.getAccessToken(), null);
});

test('apiRequest handles 204 and network errors', async () => {
  globalThis.fetch = async () => new Response(null, { status: 204 });
  assert.equal(await api.apiDelete('/api/example/1'), null);

  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await assert.rejects(
    () => api.apiGet('/api/example'),
    (error) => error instanceof api.ApiError && error.status === 0,
  );
});

test('mapBackendUser maps role, committee, permissions and numeric id', () => {
  const user = authService.mapBackendUser({
    id: 17,
    full_name: 'QA Probe Temp',
    username: 'qa_probe',
    email: 'qa@example.com',
    role: 'committee_admin',
    committee_id: 3,
    committee: 'QC',
    permissions: { view_courses: true },
    created_at: '2026-12-24T20:14:37.980104',
  });
  assert.equal(user.id, '17');
  assert.equal(user.backendId, 17);
  assert.equal(user.name, 'QA Probe Temp');
  assert.equal(user.navRole, 'admin');
  assert.equal(user.homeRoute, '/admin/dashboard');
  assert.equal(user.committeeId, 3);
  assert.equal(user.permissions.view_courses, true);
});

test('dashboard mappers match the verified live response shape', () => {
  const stats = dashboard.mapStatsFromApi({
    students: 2, members: 7, courses: 0, workshops: 0, events: 0, site_visits: 0,
  });
  assert.deepEqual(stats.map((s) => s.label), [
    'Total Students', 'Total Members', 'Total Courses',
    'Total Workshops', 'Total Events', 'Total Site Visits',
  ]);
  const activity = dashboard.mapActivityFromApi([
    { id: 'user_17', type: 'student', message: 'New user signed up', created_at: '2026-12-24T20:14:37.980104' },
  ]);
  assert.equal(activity[0].type, 'student');
  assert.equal(activity[0].message, 'New user signed up');
  assert.ok(activity[0].created_at.length > 0);
});

test('course and workshop mappers only use documented fields', () => {
  const course = courses.mapCourseFromApi({
    id: 1, title: 'Process Design', description: 'Desc', image_url: null,
    instructor: 'Dr. A', level: 'Intermediate', duration: '4 weeks', students: 12,
    parts: [{ id: 5, course_id: 1, title: 'Intro', type: 'lecture', order_index: 0, content_url: null }],
  });
  assert.equal(course.id, 1);
  assert.equal(course.name, 'Process Design');
  assert.equal(course.image, courses.DEFAULT_COURSE_IMAGE);
  assert.equal(course.parts[0].type, 'Lecture');

  const workshop = workshops.mapWorkshopFromApi({
    id: 2, title: 'Simulation', instructor: 'Eng. B', sessions_count: 1,
    sessions: [{ id: 9, workshop_id: 2, title: 'S1', description: null, date: '2026-12-01T10:00:00', mode: 'online', location_or_link: 'https://meet', materials_url: null }],
  });
  assert.equal(workshop.name, 'Simulation');
  assert.equal(workshop.sessionsCount, 1);
  assert.equal(workshop.sessions[0].date, '2026-12-01');
  assert.equal(workshop.sessions[0].time, '10:00');
});

test('points and reports API wrappers target documented paths', async () => {
  api.setAccessToken('t');
  mockJson({ user_id: 17, total_points: 9 });
  const total = await pointsApi.getPointsTotalRequest(17);
  assert.equal(total.total_points, 9);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/points/17/total');

  mockJson({ id: 1, member_id: 17, file_url: 'https://files/x.pdf', month: 'Nov', uploaded_by: 2, uploaded_at: '2026-12-01T00:00:00' }, 201);
  await pointsApi.createMonthlyReportRequest(17, { file_url: 'https://files/x.pdf', month: 'Nov' });
  assert.equal(captured.options.body, JSON.stringify({ file_url: 'https://files/x.pdf', month: 'Nov' }));

  const entry = points.mapPointEntryFromApi({ id: 3, user_id: 17, source_type: 'session', source_id: 2, points: 2, reason: 'On time', created_at: '2026-12-01T00:00:00' });
  assert.equal(entry.sourceType, 'session');
  assert.equal(entry.points, 2);
});

test('session mapper preserves backend source and local overlay separation', () => {
  const mapped = sessions.mapBackendSessionFromApi({
    id: 4, committee_id: 2, title: 'Backend Session', description: 'Desc',
    date: '2026-12-01T09:30:00', visibility: 'public', status: 'scheduled', created_by: 1,
  });
  assert.equal(mapped.id, 'api_4');
  assert.equal(mapped.backendId, 4);
  assert.equal(mapped.source, 'backend');
  assert.equal(mapped.visibility, 'public');
  assert.equal(mapped.status, 'Upcoming');
  assert.equal(mapped.localOverlay, false);
  assert.equal(mapped.date, '2026-12-01');

  const overlaid = sessions.mapBackendSessionFromApi(
    { id: 4, committee_id: 2, title: 'Backend Session', description: 'Desc', date: '2026-12-01T09:30:00', visibility: 'public', status: 'scheduled', created_by: 1 },
    { title: 'Renamed locally', targetCommittees: ['QC'] },
  );
  assert.equal(overlaid.localOverlay, true);
  assert.equal(overlaid.title, 'Renamed locally');
  assert.deepEqual(overlaid.targetCommittees, ['QC']);
});

test('events API uses documented paths and payloads', async () => {
  api.setAccessToken('t');
  mockJson({ id: 8, type: 'Event', title: 'T', description: 'D', date: '2026-12-01T10:00:00', location: 'Hall', registration_deadline: '2026-11-30T10:00:00', created_by: 1, created_by_name: 'Admin', status: 'upcoming' }, 201);
  await eventsApi.createEventRequest({ type: 'Event', title: 'T', description: 'D', date: '2026-12-01T10:00:00', location: 'Hall', registration_deadline: '2026-11-30T10:00:00' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/events/');
  assert.equal(captured.options.method, 'POST');

  mockJson({ id: 8 });
  await eventsApi.registerForEventRequest(8);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/events/8/register');
});
