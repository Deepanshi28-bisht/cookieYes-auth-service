import axios from 'axios';
import { getAccessToken, setAccessToken, notifySessionEnded } from './tokenStore';

const axiosClient = axios.create({
  baseURL: '/api',
  withCredentials: true, // send the httpOnly refresh-token cookie
});

// Attach the access token to every request that has one.
axiosClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Routes that should never trigger a refresh retry (avoids infinite loops
// when the credentials themselves are wrong, not just the token expired).
const NO_RETRY_ROUTES = ['/auth/login', '/auth/register', '/auth/refresh-token'];

let refreshPromise = null;

// If a request fails with 401 because the access token expired, try once
// to get a new one via the refresh-token cookie, then replay the request.
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    const shouldRetry =
      response?.status === 401 &&
      config &&
      !config._retried &&
      !NO_RETRY_ROUTES.some((route) => config.url?.includes(route));

    if (!shouldRetry) {
      return Promise.reject(error);
    }

    config._retried = true;

    try {
      // Multiple requests can 401 at once — share a single in-flight refresh.
      refreshPromise ??= axiosClient.post('/auth/refresh-token').finally(() => {
        refreshPromise = null;
      });

      const { data } = await refreshPromise;
      const accessToken = data?.data?.accessToken;
      if (!accessToken) throw error; // refresh didn't give us a token: fail like the original request
      setAccessToken(accessToken);
      config.headers.Authorization = `Bearer ${accessToken}`;
      return axiosClient(config);
    } catch (refreshError) {
      setAccessToken(null);
      // The server answered "no" to the refresh cookie: the session is over
      // (expired, logged out, or password reset). Tell AuthContext, which
      // sends the user to the login page. A network error isn't that — the
      // server may just be waking up — so it's passed on as a normal error.
      if (refreshError.response?.status === 401) notifySessionEnded();
      return Promise.reject(refreshError);
    }
  }
);

export default axiosClient;
