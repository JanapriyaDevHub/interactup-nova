/* ==========================================================================
   InteractUp Backend API Client
   - Connects to configured backend API (default: http://localhost:4000 when local,
     or window.INTERACTUP_API_BASE if configured for production hosting).
   - Never simulates fake authentication or stores plaintext passwords.
   - Transparently reports static-only mode when deployed on GitHub Pages without API.
   ========================================================================== */

(function () {
  const DEFAULT_LOCAL_API =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:4000"
    : "https://interactup-nova-1.onrender.com"

  const STORAGE_API_KEY = "interactup_api_base";
  const STORAGE_TOKEN_KEY = "interactup_auth_token";

  function getApiBase() {
    const custom = localStorage.getItem(STORAGE_API_KEY);
    if (custom !== null && custom.trim() !== "") return custom.trim().replace(/\/+$/, "");
    if (window.INTERACTUP_API_BASE) return String(window.INTERACTUP_API_BASE).replace(/\/+$/, "");
    return DEFAULT_LOCAL_API;
  }

  function setApiBase(url) {
    if (!url || !url.trim()) {
      localStorage.removeItem(STORAGE_API_KEY);
    } else {
      localStorage.setItem(STORAGE_API_KEY, url.trim().replace(/\/+$/, ""));
    }
  }

  function getToken() {
    return localStorage.getItem(STORAGE_TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) localStorage.setItem(STORAGE_TOKEN_KEY, token);
    else localStorage.removeItem(STORAGE_TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const base = getApiBase();
    if (!base) {
      const err = new Error(
        "No backend API URL is configured for this static site. Static hosting (such as GitHub Pages) cannot run authentication or database writes directly."
      );
      err.code = "NO_BACKEND";
      throw err;
    }

    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(`${base}${path}`, {
        method: options.method || "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined
      });
    } catch (networkErr) {
      const err = new Error(
        `Cannot reach backend server at ${base}. Ensure the InteractUp backend service is running.`
      );
      err.code = "BACKEND_UNREACHABLE";
      throw err;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  window.interactupApi = {
    getApiBase,
    setApiBase,
    getToken,
    setToken,
    request
  };
})();
