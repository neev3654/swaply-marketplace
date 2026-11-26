import axios from 'axios';

// EXPO_PUBLIC_ prefixed env vars are inlined at build time by Expo
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - will be used for JWT auth in later phases
apiClient.interceptors.request.use(
  (config) => {
    // Auth token will be attached here in future phases
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - centralized error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      console.log(
        `API Error [${error.response.status}]:`,
        error.response.data?.message || 'Unknown error'
      );
    } else if (error.request) {
      // Request was made but no response received
      console.log('Network Error: No response from server');
    } else {
      console.log('Request Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
