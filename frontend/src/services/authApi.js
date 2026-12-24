// ============================================================
// AUTH API
// Contracts from /openapi.json:
// - POST /api/auth/login (application/x-www-form-urlencoded)
// - POST /api/auth/signup (application/json)
// - GET  /api/auth/me (Bearer)
// - POST /api/auth/forgot-password, /api/auth/reset-password
// No logout or refresh-token endpoint is documented.
// ============================================================

import { apiRequest } from './apiClient';

export function loginRequest(username, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    form: { username, password },
    auth: false,
  });
}

export function signupRequest({ full_name, username, email, password }) {
  return apiRequest('/api/auth/signup', {
    method: 'POST',
    body: { full_name, username, email, password },
    auth: false,
  });
}

export function fetchCurrentUser() {
  return apiRequest('/api/auth/me', { method: 'GET' });
}

export function forgotPasswordRequest(email) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  });
}

export function resetPasswordRequest({ email, otp, new_password }) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { email, otp, new_password },
    auth: false,
  });
}
