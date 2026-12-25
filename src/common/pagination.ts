// Shared ?page= and ?limit= handling for the list endpoints.
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export interface PageQuery {
  page?: string;
  limit?: string;
}

export function paginate(query: PageQuery = {}) {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Math.floor(Number(query.limit)) || DEFAULT_LIMIT),
  );
  return { page, limit, skip: (page - 1) * limit };
}
