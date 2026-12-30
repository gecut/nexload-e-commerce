/** The page number of a listing address. The first page has the address without a number, so `1` is no page of its own. */
export function readPageParam(raw: string | undefined): number | null {
  if (raw === undefined) return 1;
  const page = /^[1-9]\d{0,4}$/u.test(raw) ? Number(raw) : 1;

  return page > 1 ? page : null;
}
