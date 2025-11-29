import axios from 'axios';

// Candidate backend URLs in priority order. Allows automatic fallback when initial port is down.
const candidateBaseURLs = (() => {
  const envUrl = import.meta.env.VITE_BACKEND_URL && import.meta.env.VITE_BACKEND_URL.trim()
    ? import.meta.env.VITE_BACKEND_URL.replace(/\/$/, '')
    : null;
  const list = [];
  if (envUrl) list.push(envUrl);
  // Common default artisan serve port
  list.push('http://localhost:8000');
  // Alternate port
  list.push('http://localhost:8002');
  // Remove duplicates while preserving order
  return list.filter((v, i) => list.indexOf(v) === i);
})();

let activeBaseURL = candidateBaseURLs[0];

const api = axios.create({
  baseURL: activeBaseURL,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

// Attempt to promote a working baseURL if current one fails with a network error
async function promoteFallback() {
  for (const url of candidateBaseURLs) {
    try {
      if (url === activeBaseURL) {
        // Already active; do a lightweight check
        await axios.get(url + '/sanctum/csrf-cookie', { withCredentials: true });
        return activeBaseURL;
      }
      await axios.get(url + '/sanctum/csrf-cookie', { withCredentials: true });
      activeBaseURL = url;
      api.defaults.baseURL = activeBaseURL;
      console.debug('[api] switched activeBaseURL ->', activeBaseURL);
      return activeBaseURL;
    } catch (e) {
      // Continue trying next candidate
    }
  }
  return activeBaseURL; // none reachable; keep original
}

// Helper to get CSRF cookie and ensure it's set before login
export const getCsrfToken = async () => {
  let attemptError = null;
  try {
    await api.get('/sanctum/csrf-cookie');
  } catch (e) {
    attemptError = e;
    // Network error (no response) -> try fallback promotion
    if (!e.response) {
      console.debug('[api] network error on CSRF; attempting fallback promotion');
      await promoteFallback();
      try {
        await api.get('/sanctum/csrf-cookie');
        attemptError = null; // succeeded after fallback
      } catch (second) {
        attemptError = second;
      }
    }
  }
  if (attemptError) {
    console.debug('CSRF fetch failed across candidates', {
      candidates: candidateBaseURLs,
      finalBaseURL: activeBaseURL,
      status: attemptError.response?.status,
      data: attemptError.response?.data
    });
    throw attemptError;
  }
  await new Promise(res => setTimeout(res, 60));
  try {
    const getCookie = (name) => {
      const match = document.cookie.match(new RegExp('(^|; )' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[2]) : null;
    };
    const xsrf = getCookie('XSRF-TOKEN');
    const sessionName = (document.cookie.match(/[-_]session=/) ? document.cookie.split(';').map(s=>s.trim()).find(c=>/[-_]session=/.test(c))?.split('=')[0] : null) || 'laravel_session';
    const laravelSession = getCookie(sessionName);
    console.debug('CSRF cookie after /sanctum/csrf-cookie', { xsrf, laravelSession, sessionName, activeBaseURL });
    return { xsrf, laravelSession };
  } catch (e) {
    return { xsrf: null, laravelSession: null };
  }
};

// Ensure X-XSRF-TOKEN is present on requests (fallback for strict environments)
api.interceptors.request.use((config) => {
  try {
    const match = document.cookie.match(new RegExp('(^|; )XSRF-TOKEN=([^;]*)'));
    if (match && !config.headers['X-XSRF-TOKEN']) {
      config.headers['X-XSRF-TOKEN'] = decodeURIComponent(match[2]);
    }
    
    // Set Content-Type to application/json for requests with data (POST, PUT, PATCH)
    if (config.data && !(config.data instanceof FormData) && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }
  } catch (e) {
    // ignore in non-browser envs
  }
  return config;
});

// Response interceptor to surface failing endpoints
api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    console.debug('API error', {
      method: error.config?.method,
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data
    });
    return Promise.reject(error);
  }
);

export default api;
