// src/lib/api.ts
import axios from "axios";
import { Console } from "console";

// ---------------------
// ⚙️ Configuration
// ---------------------

// Define the base URL used by both fetch (in Server Components) and Axios (in Client Components)
export const BASE_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000";
console.log("🔧 API Base URL:", BASE_API_URL);
// ---------------------
// 📦 Axios Instance for Client Components
// ---------------------

const api = axios.create({
  baseURL: BASE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Add response interceptor for token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        console.warn("Session expired or invalid. Redirecting to login...");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

/**
 * A drop-in replacement for native `fetch()` that auto-attaches the JWT Authorization header.
 * Use this instead of raw `fetch()` to ensure all API calls are authenticated.
 */
export const authFetch = (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers = new Headers(init?.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(url, { ...init, headers });
};

export default api;