import api, { getCsrfToken } from './axios';

// Login function for SPA cookie auth


export const login = async (email, password) => {
  // Always fetch /sanctum/csrf-cookie; rely on axios xsrf config
  await getCsrfToken();
  // Axios will attach X-XSRF-TOKEN automatically via xsrfHeaderName when cookie present
  return api.post('/api/v1/login', { email, password });
};



export const register = async (data) => {
  await getCsrfToken();
  return api.post('/api/v1/register', data);
};



export const logout = async () => {
  return api.post('/api/v1/logout');
};



export const getMe = async () => {
  return api.get('/api/v1/me');
};