import React from "react";

type SkeletonVariant =
  | "overview"
  | "analytics"
  | "table"
  | "cards"
  | "insights";

export function AdminPageSkeleton({
  variant = "overview",
  showHeader = false,
}: {
  variant?: SkeletonVariant;
  showHeader?: boolean;
}) {
  return (
    <div className="space-y-8 animate-pulse" aria-label="Loading page content">
      {showHeader && (
        <div className="space-y-2">
          <div className="h-8 w-52 rounded-lg bg-white/10" />
          <div className="h-4 w-80 max-w-full rounded bg-white/5" />
        </div>
      )}

      {/* KPI Cards Strip */}
      {(variant === "overview" ||
        variant === "analytics" ||
        variant === "table") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl glass border border-glass-border p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-white/10" />
                <div className="w-8 h-8 rounded-xl bg-white/10" />
              </div>
              <div className="h-7 w-24 rounded bg-white/15" />
              <div className="flex items-center justify-between">
                <div className="h-4 w-16 rounded-full bg-white/10" />
                <div className="h-3 w-24 rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Overview / Analytics Charts Row */}
      {(variant === "overview" || variant === "analytics") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl glass border border-glass-border p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-4 w-44 rounded bg-white/10" />
                <div className="h-3 w-56 rounded bg-white/5" />
              </div>
              <div className="flex gap-3">
                <div className="h-3 w-16 rounded bg-white/10" />
                <div className="h-3 w-16 rounded bg-white/10" />
              </div>
            </div>
            <div className="h-64 w-full rounded-xl bg-white/5" />
          </div>

          <div className="rounded-2xl glass border border-glass-border p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="h-4 w-36 rounded bg-white/10" />
              <div className="h-3 w-48 rounded bg-white/5" />
            </div>
            <div className="flex items-center justify-center py-4">
              <div className="w-40 h-40 rounded-full border-18p border-white/10" />
            </div>
            <div className="space-y-2.5 pt-2 border-t border-glass-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="h-3 w-28 rounded bg-white/10" />
                  <div className="h-3 w-10 rounded bg-white/10" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Table / Bottom Section */}
      {(variant === "overview" ||
        variant === "analytics" ||
        variant === "table") && (
        <div
          className={`grid grid-cols-1 ${
            variant === "overview" ? "lg:grid-cols-3" : ""
          } gap-6`}
        >
          <div
            className={`${
              variant === "overview" ? "lg:col-span-2" : ""
            } rounded-2xl glass border border-glass-border p-6 space-y-4`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-glass-border">
              <div className="space-y-2">
                <div className="h-4 w-44 rounded bg-white/10" />
                <div className="h-3 w-64 rounded bg-white/5" />
              </div>
              <div className="h-3 w-16 rounded bg-white/10" />
            </div>
            <div className="space-y-3">
              {[0, 1, 2, 3].map((r) => (
                <div key={r} className="h-11 w-full rounded-lg bg-white/5" />
              ))}
            </div>
          </div>

          {variant === "overview" && (
            <div className="rounded-2xl glass border border-glass-border p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="h-5 w-32 rounded-full bg-white/10" />
                <div className="h-5 w-48 rounded bg-white/15" />
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-4/5 rounded bg-white/5" />
              </div>
              <div className="h-10 w-full rounded-xl bg-white/10" />
            </div>
          )}
        </div>
      )}

      {/* Saved Builds Grid Cards */}
      {variant === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((c) => (
            <div
              key={c}
              className="rounded-2xl glass border border-glass-border p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-36 rounded bg-white/15" />
                  <div className="h-3 w-24 rounded bg-white/5" />
                </div>
                <div className="h-6 w-16 rounded-full bg-white/10" />
              </div>
              <div className="space-y-2 pt-2 border-t border-glass-border">
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
                <div className="h-3 w-2/3 rounded bg-white/5" />
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-glass-border">
                <div className="h-5 w-24 rounded bg-white/15" />
                <div className="h-7 w-20 rounded-lg bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Insights Layout */}
      {variant === "insights" && (
        <div className="space-y-6">
          <div className="rounded-2xl glass border border-glass-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-48 rounded bg-white/15" />
              <div className="h-8 w-36 rounded-xl bg-white/10" />
            </div>
            <div className="space-y-2.5">
              <div className="h-3.5 w-full rounded bg-white/5" />
              <div className="h-3.5 w-11/12 rounded bg-white/5" />
              <div className="h-3.5 w-4/5 rounded bg-white/5" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl glass border border-glass-border p-6 space-y-3"
              >
                <div className="h-4 w-40 rounded bg-white/15" />
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
