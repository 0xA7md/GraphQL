(function () {
  const QUERIES = {
    // 1) Normal query — simple user fields
    me: `{
      user {
        id
        login
      }
    }`,

    // 2) Arguments query — XP transactions with where filter + order_by
    xpTransactions: `{
      transaction(
        where: { type: { _eq: "xp" } }
        order_by: { createdAt: asc }
      ) {
        amount
        createdAt
        path
        objectId
      }
    }`,

    // 3) Nested query — result + nested user
    nestedResults: `{
      result(order_by: { createdAt: desc }, limit: 200) {
        grade
        createdAt
        path
        user {
          id
          login
        }
      }
    }`,

    // 4) Arguments + variables query — object by id
    objectById: `query ObjectById($id: Int!) {
      object(where: { id: { _eq: $id } }) {
        id
        name
        type
      }
    }`,

    // 5) Progress — fallback for pass/fail stats
    progress: `{
      progress {
        id
        grade
        createdAt
        path
        object {
          name
          type
        }
      }
    }`,

    // 5b) Projects only — used for accurate pass/fail counting
    projectsProgress: `{
      progress(
        where: { object: { type: { _eq: "project" } } }
        order_by: { createdAt: desc }
        limit: 500
      ) {
        id
        grade
        createdAt
        path
        object {
          name
          type
        }
      }
    }`,

    // 6) Audit transactions for audit ratio
    audits: `{
      transaction(
        where: {
          _or: [
            { type: { _eq: "up" } },
            { type: { _eq: "down" } }
          ]
        }
      ) {
        type
        amount
      }
    }`,

    // 7) Skills from transaction skill types
    skills: `{
      transaction(
        where: { type: { _like: "skill_%" } }
        order_by: { amount: desc }
      ) {
        type
        amount
      }
    }`,
  };

  window.QUERIES = QUERIES;
})();
