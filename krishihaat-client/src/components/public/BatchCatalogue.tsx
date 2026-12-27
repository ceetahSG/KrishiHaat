"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Search, Sprout, X } from "lucide-react";
import { BatchGridSkeleton, BatchCard } from "@/components/public/BatchCard";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  BATCH_PAGE_SIZE,
  BATCH_SORT_OPTIONS,
  CROP_CATEGORIES,
  DEFAULT_BATCH_SORT,
  MAX_SEARCH_LENGTH,
} from "@/lib/constants";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import { isApiError, publicFetch } from "@/lib/api-client";
import type { PublicBatchListResponse } from "@/types";

function buildQuery(searchParams: URLSearchParams) {
  const params = new URLSearchParams(searchParams);
  params.set("limit", String(BATCH_PAGE_SIZE));
  if (!params.has("sort")) params.set("sort", DEFAULT_BATCH_SORT);
  return params;
}

export function BatchCatalogue() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const searchParam = searchParams.get("search") ?? "";
  const [searchDraft, setSearchDraft] = React.useState({
    source: searchParam,
    value: searchParam,
  });
  const search =
    searchDraft.source === searchParam ? searchDraft.value : searchParam;
  const [result, setResult] = React.useState<
    | { query: string; attempt: number; status: "loading" }
    | { query: string; attempt: number; status: "ready"; data: PublicBatchListResponse }
    | { query: string; attempt: number; status: "error"; message: string }
  >({ query: "", attempt: -1, status: "loading" });
  const [attempt, setAttempt] = React.useState(0);
  const loading =
    result.query !== queryString ||
    result.attempt !== attempt ||
    result.status === "loading";
  const data = !loading && result.status === "ready" ? result.data : null;
  const error = !loading && result.status === "error" ? result.message : null;

  const updateQuery = React.useCallback(
    (update: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(queryString);
      update(params);
      params.set("limit", String(BATCH_PAGE_SIZE));
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, queryString, router],
  );

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const value = search.trim().slice(0, MAX_SEARCH_LENGTH);
      if (value === searchParam) return;
      updateQuery((params) => {
        if (value) params.set("search", value);
        else params.delete("search");
        params.delete("page");
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, searchParam, updateQuery]);

  React.useEffect(() => {
    const controller = new AbortController();
    const params = buildQuery(new URLSearchParams(queryString));
    const query = params.toString();
    publicFetch<PublicBatchListResponse>(`/api/batches?${query}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setResult({ query: queryString, attempt, status: "ready", data: response });
        }
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setResult({
            query: queryString,
            attempt,
            status: "error",
            message: isApiError(cause)
              ? cause.message
              : "We couldn't load harvests. Check your connection and try again.",
          });
        }
      });
    return () => controller.abort();
  }, [queryString, attempt]);

  const activeFilters = [
    searchParams.get("category"),
    searchParams.get("district"),
  ].filter((value): value is string => Boolean(value));
  const currentPage = Number(searchParams.get("page") ?? "1");
  const totalPages = data?.totalPages ?? 0;
  const pageNumbers =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, index) => index + 1)
      : Array.from(
          new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages]),
        )
          .filter((page) => page >= 1 && page <= totalPages)
          .sort((a, b) => a - b);

  function clearFilters() {
    setSearchDraft({ source: searchParam, value: "" });
    updateQuery((params) => {
      params.delete("search");
      params.delete("category");
      params.delete("district");
      params.delete("page");
      params.delete("sort");
    });
  }

  return (
    <section className="section">
      <div className="container">
        <div className="sec-head">
          <div className="sec-head__main">
            <p className="eyebrow">Harvests</p>
            <h1 className="sec-head__title">This season&apos;s open harvests</h1>
          </div>
          <p className="sec-head__note">
            Every listing names its grower, district, harvest date and kilograms still available.
          </p>
        </div>

        <div className="catalogue-toolbar">
          <div className="catalogue-search field">
            <label className="field__label" htmlFor="batch-search">Search harvests</label>
            <div className="input-wrap">
              <Search className="icon" aria-hidden="true" />
              <input
                id="batch-search"
                className="input"
                type="search"
                maxLength={MAX_SEARCH_LENGTH}
                value={search}
                placeholder="Crop or batch name"
                onChange={(event) =>
                  setSearchDraft({ source: searchParam, value: event.currentTarget.value })
                }
              />
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="batch-category">Category</label>
            <select
              className="select"
              id="batch-category"
              value={searchParams.get("category") ?? ""}
              onChange={(event) =>
                updateQuery((params) => {
                  if (event.currentTarget.value) params.set("category", event.currentTarget.value);
                  else params.delete("category");
                  params.delete("page");
                })
              }
            >
              <option value="">All categories</option>
              {CROP_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="batch-district">District</label>
            <select
              className="select"
              id="batch-district"
              value={searchParams.get("district") ?? ""}
              onChange={(event) =>
                updateQuery((params) => {
                  if (event.currentTarget.value) params.set("district", event.currentTarget.value);
                  else params.delete("district");
                  params.delete("page");
                })
              }
            >
              <option value="">All districts</option>
              {DISTRICTS_ALPHABETICAL.map((district) => <option key={district}>{district}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="batch-sort">Sort by</label>
            <select
              className="select"
              id="batch-sort"
              value={searchParams.get("sort") ?? DEFAULT_BATCH_SORT}
              onChange={(event) =>
                updateQuery((params) => {
                  params.set("sort", event.currentTarget.value);
                  params.delete("page");
                })
              }
            >
              {BATCH_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        {activeFilters.length || searchParams.has("search") ? (
          <div className="catalogue-active">
            <div className="chips" aria-label="Active filters">
              {searchParams.get("search") ? (
                <button className="chip" type="button" onClick={() => {
                  setSearchDraft({ source: searchParam, value: "" });
                  updateQuery((params) => { params.delete("search"); params.delete("page"); });
                }}>
                  Search: {searchParams.get("search")} <X className="icon" aria-hidden="true" />
                </button>
              ) : null}
              {activeFilters.map((filter) => (
                <button
                  className="chip"
                  type="button"
                  key={filter}
                  onClick={() => updateQuery((params) => {
                    if (params.get("category") === filter) params.delete("category");
                    if (params.get("district") === filter) params.delete("district");
                    params.delete("page");
                  })}
                >
                  {filter} <X className="icon" aria-hidden="true" />
                </button>
              ))}
            </div>
            <button className="btn btn--ghost btn--sm" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : null}

        <div className="catalogue-result-count" aria-live="polite" aria-atomic="true">
          {loading ? "Loading open harvests…" : error ? "Harvest results unavailable" : (
            <><strong>{data?.total ?? 0}</strong> open harvest{data?.total === 1 ? "" : "s"}</>
          )}
        </div>

        {loading ? <BatchGridSkeleton count={6} /> : error ? (
          <div className="alert alert--danger" role="alert">
            <AlertCircle className="icon" aria-hidden="true" />
            <div className="alert__body">
              <strong className="alert__title">Harvests could not be loaded.</strong>
              <p>{error}</p>
              <button className="text-link" type="button" onClick={() => setAttempt((value) => value + 1)}>
                Try again
              </button>
            </div>
          </div>
        ) : data?.batches.length ? (
          <>
            <div className="batch-grid">
              {data.batches.map((batch) => <BatchCard key={batch._id} batch={batch} />)}
            </div>
            {totalPages > 1 ? (
              <nav className="catalogue-pagination" aria-label="Harvest pages">
                <button
                  className="btn btn--outline btn--sm"
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => updateQuery((params) => params.set("page", String(currentPage - 1)))}
                >
                  Previous
                </button>
                <div className="catalogue-pagination__pages">
                  {pageNumbers.map((page, index) => (
                    <React.Fragment key={page}>
                      {index > 0 && page - pageNumbers[index - 1] > 1 ? <span aria-hidden="true">…</span> : null}
                      <button
                        type="button"
                        className="page-btn"
                        aria-current={page === currentPage ? "page" : undefined}
                        aria-label={`Page ${page}`}
                        onClick={() => updateQuery((params) => params.set("page", String(page)))}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
                <button
                  className="btn btn--outline btn--sm"
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateQuery((params) => params.set("page", String(currentPage + 1)))}
                >
                  Next
                </button>
              </nav>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={<Sprout className="icon" />}
            title="No harvests match these filters."
            description="Try a different crop or district, or clear your filters to see every open harvest."
            action={(
              <>
                <button className="btn btn--primary" type="button" onClick={clearFilters}>Clear filters</button>
                <Link className="btn btn--outline" href="/">Back home</Link>
              </>
            )}
          />
        )}
      </div>
    </section>
  );
}
