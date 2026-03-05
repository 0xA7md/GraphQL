(function () {
  async function graphqlRequest({ query, variables }) {
    const domain = window.AppStorage.getDomain();
    const token = window.AppStorage.getToken();

    if (!domain) throw new Error("Configuration error. Please reload the page.");
    if (!token) throw new Error("Missing JWT. Please login again.");

    const res = await fetch(`https://${domain}/api/graphql-engine/v1/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables: variables ?? {} }),
    });

    if (res.status === 401 || res.status === 403) {
      window.Auth.signout();
      window.location.replace("./index.html");
      throw new Error("Session expired or unauthorized. Please login again.");
    }

    if (!res.ok) {
      throw new Error(`GraphQL HTTP error: ${res.status}`);
    }

    const payload = await res.json();
    if (payload.errors?.length) {
      const message = payload.errors.map((e) => e.message).join("\n");
      throw new Error(message || "GraphQL error");
    }

    return payload.data;
  }

  window.GQL = {
    graphqlRequest,
  };
})();
