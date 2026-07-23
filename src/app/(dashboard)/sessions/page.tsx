"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

type LoginSession = {
  id: string;
  token: string;
  deviceName: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
  createdAt: string;
};

export default function SessionsPage() {
  const { data: session } = useSession();
  const [sessions, setSessions] = useState<LoginSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const fetchSessions = () => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((d) => setSessions(d.data || []))
      .catch(() => setError("Failed to load sessions"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    try {
      await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Failed to revoke session");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAll = async () => {
    if (!confirm("Revoke all other sessions? You will remain logged in on this device.")) return;

    try {
      const otherSessions = sessions.filter(
        (s) => s.token !== sessions[0]?.token
      );
      await Promise.all(
        otherSessions.map((s) =>
          fetch(`/api/sessions/${s.id}`, { method: "DELETE" })
        )
      );
      setSessions((prev) => prev.slice(0, 1));
    } catch {
      setError("Failed to revoke sessions");
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const currentSession = sessions.find(
    (s) => s.userAgent === (typeof navigator !== "undefined" ? navigator.userAgent : "")
  ) || sessions[0];

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <Link
          href="/profile"
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          &larr; Back to Profile
        </Link>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Sessions</h1>
            <p className="text-slate-600">Manage your active login sessions</p>
          </div>
          {sessions.length > 1 && (
            <button
              onClick={handleRevokeAll}
              className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              Revoke All Others
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700 border border-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-slate-500">Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl bg-white p-12 shadow-sm border border-slate-200 text-center">
          <p className="text-slate-500">No active sessions found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const isCurrent = s.id === currentSession?.id;
            return (
              <div
                key={s.id}
                className={`rounded-xl bg-white p-5 shadow-sm border ${
                  isCurrent ? "border-emerald-200 ring-1 ring-emerald-100" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-10 w-10 items-center justify-center rounded-lg ${
                        isCurrent ? "bg-emerald-100" : "bg-slate-100"
                      }`}
                    >
                      <svg
                        className={`h-5 w-5 ${isCurrent ? "text-emerald-600" : "text-slate-500"}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 7.41A2.25 2.25 0 0 1 2.25 5.496V5.25"
                        />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">
                          {s.deviceName || "Unknown Device"}
                        </p>
                        {isCurrent && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {s.ipAddress || "Unknown IP"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Last active: {formatDate(s.lastActiveAt)}
                        {" · "}
                        Started: {formatDate(s.createdAt)}
                      </p>
                    </div>
                  </div>
                  {!isCurrent && (
                    <button
                      onClick={() => handleRevoke(s.id)}
                      disabled={revokingId === s.id}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors disabled:opacity-50"
                    >
                      {revokingId === s.id ? "Revoking..." : "Revoke"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
