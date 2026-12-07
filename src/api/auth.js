const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
const API_BASE_URL = (configuredApiBaseUrl || "http://127.0.0.1:8000/api").replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "lectureiq-access-token";
const REFRESH_TOKEN_KEY = "lectureiq-refresh-token";
let refreshRequest;

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function getConnectionError() {
  if (import.meta.env.PROD && !configuredApiBaseUrl) {
    return new ApiError(
      "The backend API is not configured for this deployed site. The demo account works only with the local backend.",
      0,
    );
  }
  return new ApiError(
    `Cannot reach the LectureIQ backend at ${API_BASE_URL}. For local sign-in, start Django with "cd backend; python manage.py runserver". The demo account exists only in your local database.`,
    0,
  );
}

function getErrorMessage(data) {
  if (typeof data?.detail === "string") return data.detail;
  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([field, messages]) => {
        const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
        return field === "non_field_errors" ? text : `${field}: ${text}`;
      })
      .join(" ");
  }
  return "The request could not be completed.";
}

async function readResponse(response) {
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json();
  return null;
}

function saveTokens(tokens) {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  window.sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
}

export function clearTokens() {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function hasAccessToken() {
  return Boolean(window.sessionStorage.getItem(ACCESS_TOKEN_KEY));
}

async function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const refresh = window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
      if (!refresh) throw new ApiError("Your session has expired. Please sign in again.", 401);

      let response;
      try {
        response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
      } catch {
        throw getConnectionError();
      }
      const data = await readResponse(response);
      if (!response.ok) {
        throw new ApiError(getErrorMessage(data), response.status, data);
      }
      saveTokens(data);
    })().finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

async function request(path, { method = "GET", body, authenticated = true } = {}, retry = true) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const requestBody = typeof body === "function" ? body() : body;

  const access = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (authenticated && access) headers.Authorization = `Bearer ${access}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
    });
  } catch {
    throw getConnectionError();
  }
  const data = await readResponse(response);

  if (
    response.status === 401 &&
    retry &&
    authenticated &&
    access &&
    !path.includes("/auth/token/refresh/")
  ) {
    try {
      await refreshAccessToken();
      return request(path, { method, body, authenticated }, false);
    } catch (error) {
      clearTokens();
      throw new ApiError("Your session has expired. Please sign in again.", 401, error.data);
    }
  }
  if (!response.ok) {
    throw new ApiError(getErrorMessage(data), response.status, data);
  }
  return data;
}

export function registerTeacher(details) {
  return request("/auth/register/", { method: "POST", body: details, authenticated: false });
}

export function loginTeacher(credentials) {
  return request("/auth/login/", { method: "POST", body: credentials, authenticated: false });
}

export function getCurrentTeacher() {
  return request("/auth/me/");
}

export function logoutTeacher() {
  return request("/auth/logout/", {
    method: "POST",
    body: () => ({
      refresh: window.sessionStorage.getItem(REFRESH_TOKEN_KEY),
    }),
  });
}

export { saveTokens };
