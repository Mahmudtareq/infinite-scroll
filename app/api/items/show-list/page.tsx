"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Column } from "@/components/Column";
import DataTable from "@/components/DataTable";
import api from "@/lib/apiClient";
import { Item, Paged } from "@/types/page";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";

const PAGE_SIZE = 10;

export default function ShowListPage() {
  const qc = useQueryClient();

  // --- track scroll to gate next-page loads ---
  const userScrolledRef = useRef(false);
  const scrollYRef = useRef(0);
  const lastFetchScrollYRef = useRef(-1);

  // adaptive rootMargin: 20% of current viewport height (no hard-coded px)
  const rootMargin = useMemo(() => {
    if (typeof window === "undefined") return "0px 0px 0px 0px";
    const preload = Math.round(window.innerHeight * 0.2);
    return `0px 0px ${preload}px 0px`;
  }, []);

  const {
    data,
    error,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["items", PAGE_SIZE],
    queryFn: async ({ pageParam = 1 }) =>
      api.get<Paged<Item>>(`/api/items?page=${pageParam}&limit=${PAGE_SIZE}`, {
        revalidate: 0,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  // Flatten pages => rows for the table
  const rows = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data]);

  // Sentinel
  const { ref: sentinelRef, inView } = useInView({
    root: null,
    rootMargin,
    threshold: 1,
    initialInView: false,
  });

  // Auto-load next page when sentinel appears
  useEffect(() => {
    if (!inView) return;
    if (!hasNextPage) return;
    if (isFetchingNextPage) return;
    void fetchNextPage();
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // TanStack Table
  const table = useReactTable({
    data: rows,
    columns: Column,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // Optional manual refresh: fully reset cache then re-fetch page 1
  const handleRefresh = useCallback(async () => {
    qc.removeQueries({ queryKey: ["items"] });
    await refetch();
  }, [qc, refetch]);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Infinite Scroll (React Query)</h1>
        <Button variant="outline" onClick={handleRefresh} disabled={isFetching}>
          Refresh
        </Button>
      </div>

      {/* Errors */}
      {error ? (
        <div className="text-sm text-red-600 border rounded-md p-4">
          {(error as Error)?.message ?? "Failed to load"}
        </div>
      ) : null}

      {/* Empty */}
      {!isLoading && rows.length === 0 && !error && (
        <div className="text-sm text-muted-foreground border rounded-md p-6">
          No data found.
        </div>
      )}

      {/* Table */}
      <div className="max-w-[500px] mx-auto min-h-[500px]">
        {rows.length > 0 && <DataTable table={table} />}
      </div>

      {/* Footer state */}
      <div className="flex items-center justify-center py-4 gap-4">
        {isFetchingNextPage && (
          <span className="text-sm text-muted-foreground">Loading…</span>
        )}
        {!hasNextPage && rows.length > 0 && !isFetchingNextPage && (
          <span className="text-sm text-muted-foreground">
            You’re all caught up.
          </span>
        )}
      </div>

      {/* Sentinel (keep at the very bottom) */}
      <div ref={sentinelRef} aria-hidden />
    </div>
  );
}
