"use client";

import { Column } from "@/components/Column";
import DataTable from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import { useIntersection } from "@/hooks/useIntersection";
import api from "@/lib/apiClient";
import { Item, Paged } from "@/types/page";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useCallback, useEffect, useRef, useState } from "react";
import ShowListPage from "./api/items/show-list/page";

const PAGE_SIZE = 10;

export default function Home() {
  const [rows, setRows] = useState<Item[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userScrolled, setUserScrolled] = useState(false);

  // --- StrictMode + double-fire + duplicate-page guards ---
  const didInitRef = useRef(false);
  const inFlightRef = useRef(false);
  const lastLoadedPageRef = useRef(0);

  useEffect(() => {
    const onScroll = () => setUserScrolled(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const loadPage = useCallback(async (nextPage: number, replace = false) => {
    // prevent overlapping requests
    if (inFlightRef.current) return;

    // don't re-load a page we've already appended unless replacing
    if (!replace && nextPage <= lastLoadedPageRef.current) return;

    inFlightRef.current = true;
    setIsFetching(true);
    setError(null);

    try {
      const res = await api.get<Paged<Item>>(
        `/api/items?page=${nextPage}&limit=${PAGE_SIZE}`,
        { revalidate: 0 }
      );

      setRows((prev) => (replace ? res.data : [...prev, ...res.data]));
      setPage(nextPage);
      setHasMore(res.nextPage !== null);
      lastLoadedPageRef.current = nextPage;
    } catch (e: any) {
      setError(e?.message || "Failed to load data");
    } finally {
      setIsFetching(false);
      inFlightRef.current = false;
    }
  }, []);

  // less aggressive intersection to avoid instant trigger
  const { ref: sentinelRef, isIntersecting } = useIntersection<HTMLDivElement>({
    rootMargin: "0px 0px 200px 0px",
    threshold: 0,
  });

  // initial load (StrictMode-safe)
  useEffect(() => {
    if (!userScrolled) return; // gate until user scrolls
    if (!isIntersecting || isFetching || !hasMore) return;
    void loadPage(page + 1);
  }, [userScrolled, isIntersecting, isFetching, hasMore, page, loadPage]);

  // ✅ Load ONLY page 1 on mount (StrictMode-safe)
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    void loadPage(1, true);
  }, [loadPage]);

  const table = useReactTable({
    data: rows,
    columns: Column,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="p-4 space-y-4">
      {/* <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Infinite Scroll Demo</h1>
        <Button
          variant="outline"
          onClick={() => {
            lastLoadedPageRef.current = 0; // reset dupe guard
            void loadPage(1, true);
          }}
          disabled={isFetching}
        >
          Refresh
        </Button>
      </div>

      {!isFetching && rows.length === 0 && !error && (
        <div className="text-sm text-muted-foreground border rounded-md p-6">
          No data found.
        </div>
      )}

      {error && (
        <div className="text-sm text-red-600 border rounded-md p-4">
          {error}
        </div>
      )}
      <div className="max-w-md min-h-screen mx-auto mt-10 mb-5">
        {rows.length > 0 && <DataTable table={table} />}
      </div>

      <div className="flex items-center justify-center py-4">
        {isFetching && (
          <span className="text-sm text-muted-foreground">Loading…</span>
        )}
        {!hasMore && rows.length > 0 && !isFetching && (
          <span className="text-sm text-muted-foreground">
            You’re all caught up.
          </span>
        )}
      </div> */}

      {/* Sentinel at the bottom */}
      {/* <div ref={sentinelRef} aria-hidden /> */}

      <ShowListPage />
    </div>
  );
}
