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
const feedback = await server.ssrLoadModule('/src/services/feedbackService.js');
const access = await server.ssrLoadModule('/src/services/accessService.js');
const certificates = await server.ssrLoadModule('/src/services/certificatesService.js');
const database = await server.ssrLoadModule('/src/services/databaseApi.js');
const eventsApi = await server.ssrLoadModule('/src/services/eventsApi.js');
const sessionsApi = await server.ssrLoadModule('/src/services/sessionsApi.js');
const pointsApi = await server.ssrLoadModule('/src/services/pointsApi.js');
const coursesApi = await server.ssrLoadModule('/src/services/coursesApi.js');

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
  api.setAccessToken('test-token');
});
after(() => { globalThis.fetch = originalFetch; });

test('forgot and reset password use documented payloads', async () => {
  mockJson({});
  await authApi.forgotPasswordRequest('qa@example.com');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/auth/forgot-password');
  assert.equal(captured.options.headers.Authorization, undefined);
  assert.equal(captured.options.body, JSON.stringify({ email: 'qa@example.com' }));

  mockJson({});
  await authApi.resetPasswordRequest({ email: 'qa@example.com', otp: '123456', new_password: 'NewPass1' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/auth/reset-password');
  assert.equal(
    captured.options.body,
    JSON.stringify({ email: 'qa@example.com', otp: '123456', new_password: 'NewPass1' }),
  );
});

test('feedback service covers list, create, flag, reported and delete', async () => {
  const item = {
    id: 4, user_id: 2, target_type: 'course', target_id: 9,
    comment: 'Great', is_reported: false, is_deleted: false, created_at: '2026-12-01T10:00:00',
  };
  mockJson([item]);
  const list = await feedback.listFeedback({ targetType: 'course', targetId: 9 });
  assert.equal(list[0].targetType, 'course');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/feedback/?target_type=course&target_id=9');
  assert.equal(captured.options.headers.Authorization, undefined);

  mockJson(item, 201);
  const created = await feedback.createFeedback({ target_type: 'course', target_id: '9', comment: 'Great' });
  assert.equal(created.targetId, 9);
  assert.equal(captured.options.body, JSON.stringify({ target_type: 'course', target_id: 9, comment: 'Great' }));

  mockJson({ items: [{ ...item, is_reported: true }] });
  const reported = await feedback.listReportedFeedback();
  assert.equal(reported[0].isReported, true);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/feedback/reported');

  mockJson({});
  await feedback.flagFeedback(4);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/feedback/4/report');

  mockJson({});
  await feedback.removeFeedback(4);
  assert.equal(captured.options.method, 'DELETE');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/feedback/4');
});

test('access permissions service maps list and upsert', async () => {
  mockJson({ items: [{ id: 1, section_name: 'courses', committee_id: 3, can_edit: true, granted_by: 1, updated_at: '2026-12-01T00:00:00' }] });
  const list = await access.listAccessPermissions();
  assert.equal(list[0].sectionName, 'courses');
  assert.equal(list[0].committeeId, 3);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/access-permissions/');

  mockJson({ id: 2, section_name: 'workshops', committee_id: 4, can_edit: false, granted_by: 1, updated_at: '2026-12-01T00:00:00' });
  const saved = await access.setAccessPermission({ section_name: 'workshops', committee_id: '4', can_edit: false });
  assert.equal(saved.canEdit, false);
  assert.equal(captured.options.body, JSON.stringify({ section_name: 'workshops', committee_id: 4, can_edit: false }));
});

test('certificate service covers list, detail, generate and manual', async () => {
  const cert = { id: 7, user_id: 2, type: 'course', source_id: 5, pdf_url: 'https://files/c.pdf', issued_at: '2026-12-01T00:00:00' };
  mockJson({ items: [cert] });
  const list = await certificates.listCertificates();
  assert.equal(list[0].pdfUrl, 'https://files/c.pdf');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/certificates/');

  mockJson(cert);
  await certificates.getCertificate(7);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/certificates/7');

  mockJson(cert, 201);
  await certificates.generateCertificate({ source_type: 'course', source_id: '5' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/certificates/generate');
  assert.equal(captured.options.body, JSON.stringify({ source_type: 'course', source_id: 5 }));

  mockJson(cert, 201);
  await certificates.createManualCertificate({ username: 'sara', title: 'Outstanding' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/certificates/manual');
  assert.equal(captured.options.body, JSON.stringify({ username: 'sara', title: 'Outstanding' }));
});

test('committee database flat-row API paths and bodies', async () => {
  mockJson([{ id: 1, committee_id: 2, row_data: { a: 1 }, created_by: 1, updated_at: '2026-12-01T00:00:00' }]);
  await database.listCommitteeDatabaseRequest(2, { skip: 0, limit: 50 });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/committees/2/database?skip=0&limit=50');

  mockJson({ id: 1, committee_id: 2, row_data: { a: 1 }, created_by: 1, updated_at: '2026-12-01T00:00:00' }, 201);
  await database.createDatabaseRowRequest(2, { row_data: { a: 1 } });
  assert.equal(captured.options.body, JSON.stringify({ row_data: { a: 1 } }));

  mockJson({ id: 1, committee_id: 2, row_data: { a: 2 }, created_by: 1, updated_at: '2026-12-02T00:00:00' });
  await database.updateDatabaseRowRequest(2, 1, { row_data: { a: 2 } });
  assert.equal(captured.options.method, 'PUT');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/committees/2/database/1');

  mockJson(undefined, 204);
  await database.deleteDatabaseRowRequest(2, 1);
  assert.equal(captured.options.method, 'DELETE');
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/committees/2/database/1');
});

test('previously unmapped event, session, report and course-part endpoints', async () => {
  mockJson({});
  await eventsApi.markEventAttendanceRequest(8, { user_id: 17, status: 'attended' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/events/8/attendance');
  assert.equal(captured.options.body, JSON.stringify({ user_id: 17, status: 'attended' }));

  mockJson({});
  await sessionsApi.saveSessionScoringRequest(4, {
    user_id: 17, attendance_status: 'on-time', task_status: 'on-time',
    engagement_status: 'active', bonus_points: 1,
  });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/sessions/4/scoring');
  assert.equal(captured.options.body.includes('"bonus_points":1'), true);

  mockJson({ id: 3, member_id: 17, file_url: 'https://files/r.pdf', month: 'Nov', uploaded_by: 2, uploaded_at: '2026-12-01T00:00:00' }, 201);
  await pointsApi.createMonthlyReportRequest(17, { file_url: 'https://files/r.pdf', month: 'Nov' });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/reports/members/17/monthly-report');

  mockJson({ id: 1, course_id: 5, title: 'Intro', type: 'lecture', order_index: 0, content_url: null }, 201);
  await coursesApi.addCoursePartRequest(5, { title: 'Intro', type: 'lecture', order_index: 0, content_url: null });
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/courses/5/parts');

  mockJson(undefined, 204);
  await coursesApi.deleteCoursePartRequest(5, 1);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/courses/5/parts/1');

  mockJson({});
  await coursesApi.completeCoursePartRequest(5, 1);
  assert.equal(captured.url, 'https://aiche-8ajx.vercel.app/api/courses/5/parts/1/complete');
});
