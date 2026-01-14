// src/lib/api.ts
import axios from "axios";

// ---------------------
// ⚙️ Configuration
// ---------------------

// Define the base URL used by both fetch (in Server Components) and Axios (in Client Components)
export const BASE_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000";

// ---------------------
// 📦 Axios Instance for Client Components
// ---------------------

const api = axios.create({
  // Use the defined base URL
  baseURL: BASE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;