/**
 * Shared GraphQL fetch helper for local modules (`prl` and `params`).
 * Handles CSRF headers, HTTP status checks, and GraphQL `errors` array.
 */

function getCookie(name) {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : "";
}

export async function gqlRequest(query, variables = {}, endpoint = "/api/graphql") {
  const csrfToken = getCookie("csrftoken");
  const headers = {
    "Content-Type": "application/json",
  };
  if (csrfToken) {
    headers["X-CSRFToken"] = csrfToken;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Erro de rede (${response.status})`);
  }

  const result = await response.json();
  if (result.errors && result.errors.length > 0) {
    throw new Error(result.errors[0].message || "Erro ao executar operação.");
  }

  return result.data;
}

export default gqlRequest;
