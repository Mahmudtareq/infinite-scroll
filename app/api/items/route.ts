import { NextResponse } from "next/server";

type Item = { id: string; name: string; createdAt: string };

const ITEMS: Item[] = Array.from({ length: 123 }, (_, i) => ({
  id: String(i + 1),
  name: `Item #${i + 1}`,
  createdAt: new Date(Date.now() - i * 60 * 60 * 1000).toISOString(),
}));

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") ?? "1");
  const limit = Number(searchParams.get("limit") ?? "10");

  const start = (page - 1) * limit;
  const end = start + limit;
  const data = ITEMS.slice(start, end);
  const nextPage = end < ITEMS.length ? page + 1 : null;

  return NextResponse.json({ data, nextPage, total: ITEMS.length });
}
