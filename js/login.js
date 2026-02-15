(function () {
  const form = document.getElementById("loginForm");
  const identifierInput = document.getElementById("identifierInput");
  const passwordInput = document.getElementById("passwordInput");
  const loginButton = document.getElementById("loginButton");
  const loginError = document.getElementById("loginError");

  // If already logged in, go to profile.
  if (window.AppStorage.getToken()) {
    window.location.replace("./profile.html");
  }

  function setError(message) {
    loginError.textContent = message || "";
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setError("");

    loginButton.disabled = true;
    loginButton.textContent = "Signing in…";

    try {
      await window.Auth.signin({
        domain: "",
        identifier: identifierInput.value.trim(),
        password: passwordInput.value,
      });
      window.location.replace("./profile.html");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Sign in";
    }
  });
})();
