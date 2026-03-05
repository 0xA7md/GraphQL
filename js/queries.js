(function () {
  const QUERIES = {
    // User
    me: `{
      user {
        id
        login
      }
    }`,

    // XP total (aggregate)
    xpTotal: `{
      transaction_aggregate(
        where: {
          type: { _eq: "xp" }
          path: { _like: "%/bh-module/%" }
          _or: [
            { path: { _nlike: "%/piscine%" } }
            { path: { _eq: "/bahrain/bh-module/piscine-js" } }
            { path: { _eq: "/bahrain/bh-module/piscine-rust" } }
          ]
        }
      ) {
        aggregate {
          sum {
            amount
          }
        }
      }
    }`,

    // XP history
    xpHistory: `{
      transaction(
        where: {
          type: { _eq: "xp" }
          path: { _like: "%/bh-module/%" }
          _or: [
            { path: { _nlike: "%/piscine%" } }
            { path: { _eq: "/bahrain/bh-module/piscine-js" } }
            { path: { _eq: "/bahrain/bh-module/piscine-rust" } }
          ]
        }
        order_by: { createdAt: asc }
      ) {
        amount
        createdAt
        path
        objectId
      }
    }`,

    // Project pass/fail aggregates
    projectStats: `{
      total_projects: result_aggregate(
        where: {
          object: { type: { _eq: "project" } }
        }
      ) {
        aggregate {
          count(columns: objectId, distinct: true)
        }
      }
      passed_projects: result_aggregate(
        where: {
          grade: { _gt: 1 }
          object: { type: { _eq: "project" } }
        }
      ) {
        aggregate {
          count(columns: objectId, distinct: true)
        }
      }
      failed_projects: result_aggregate(
        where: {
          grade: { _gt: -1, _lt: 1 }
          object: { type: { _eq: "project" } }
        }
      ) {
        aggregate {
          count(columns: objectId, distinct: true)
        }
      }
    }`,

    // Audit ratio aggregates
    audits: `{
      Done: transaction_aggregate(
        where: { type: { _eq: "up" } }
      ) {
        aggregate {
          sum {
            amount
          }
        }
      }
      Receive: transaction_aggregate(
        where: { type: { _eq: "down" } }
      ) {
        aggregate {
          sum {
            amount
          }
        }
      }
    }`,

    // Skills
    skills: `{
      transaction(
        where: { type: { _like: "skill_%" } }
      ) {
        type
      }
    }`,
  };

  window.QUERIES = QUERIES;
})();
