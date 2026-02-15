(function () {
  const TOKEN_KEY = "gqlprofile.jwt";
  const DOMAIN = "learn.reboot01.com";

  window.AppStorage = {
    getToken() {
      return localStorage.getItem(TOKEN_KEY) || "";
    },
    setToken(token) {
      localStorage.setItem(TOKEN_KEY, token);
    },
    clearToken() {
      localStorage.removeItem(TOKEN_KEY);
    },

    getDomain() {
      return DOMAIN;
    },
  };
})();
