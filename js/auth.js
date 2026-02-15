(function () {
  function base64EncodeUnicode(input) {
    // Supports non-ascii usernames/passwords
    const utf8Bytes = new TextEncoder().encode(input);
    let binary = "";
    for (const b of utf8Bytes) binary += String.fromCharCode(b);
    return btoa(binary);
  }

  const DOMAIN = "learn.reboot01.com";

  async function signin({ domain, identifier, password }) {
    void domain;
    const normalizedDomain = DOMAIN;

    if (!identifier || !password) {
      throw new Error("Please enter your username/email and password.");
    }

    const basic = base64EncodeUnicode(`${identifier}:${password}`);

    const res = await fetch(`https://${normalizedDomain}/api/auth/signin`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
      },
    });

    if (!res.ok) {
      // The endpoint may return empty body; keep message user-friendly.
      if (res.status === 401 || res.status === 403) {
        throw new Error("Invalid credentials. Check username/email and password.");
      }
      throw new Error(`Signin failed (HTTP ${res.status}).`);
    }

    let token = (await res.text()).trim();
    // The endpoint may return a JSON-encoded string (e.g. "eyJ...") — unwrap it.
    if (token.startsWith('"') && token.endsWith('"')) {
      try { token = JSON.parse(token); } catch { /* keep as-is */ }
    }
    if (!token) {
      throw new Error("Signin succeeded but no JWT was returned.");
    }

    window.AppStorage.setToken(token);
    return token;
  }

  function signout() {
    window.AppStorage.clearToken();
  }

  function requireAuthOrRedirect() {
    const token = window.AppStorage.getToken();
    if (!token) {
      window.location.replace("./index.html");
      return false;
    }
    return true;
  }

  // Optional helper: decode JWT payload for debugging (not relied on for auth)
  function parseJwt(token) {
    try {
      const parts = token.split(".");
      if (parts.length < 2) return null;
      const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), "=");
      const json = atob(padded);
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  window.Auth = {
    signin,
    signout,
    requireAuthOrRedirect,
    parseJwt,
  };
})();
