"use client";

import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";

type Account = {
  id: string;
  name: string;
  type: string;
  source: string | null;
  balance: string;
  currency: string;
  isActive: boolean;
};

export default function EditAccountPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [account, setAccount] = useState<Account | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState("checking");
  const [source, setSource] = useState("");
  const [balance, setBalance] = useState("");
  const [currency, setCurrency] = useState("GHS");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetch(`/api/accounts/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const a = d.data;
          setAccount(a);
          setName(a.name);
          setType(a.type);
          setSource(a.source || "");
          setBalance(a.balance);
          setCurrency(a.currency);
          setIsActive(a.isActive);
        } else {
          setError("Account not found");
        }
      })
      .catch(() => setError("Failed to load account"))
      .finally(() => setFetching(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/accounts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          source: source || null,
          balance,
          currency,
          isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to update account");
      } else {
        router.push("/accounts");
      }
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this account? This cannot be undone.")) return;

    try {
      await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      router.push("/accounts");
    } catch {
      setError("Failed to delete account");
    }
  };

  if (fetching) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-slate-500">Loading...</p>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-red-600">{error || "Account not found"}</p>
        <Link href="/accounts" className="mt-4 block text-sm text-slate-500 hover:text-slate-700">
          &larr; Back to Accounts
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <Link
          href="/accounts"
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          &larr; Back to Accounts
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Edit Account</h1>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Account Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Account Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="checking">Checking</option>
                <option value="savings">Savings</option>
                <option value="credit">Credit Card</option>
                <option value="investment">Investment</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="GHS">GHS - Ghana Cedi</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="CAD">CAD</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Source
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              placeholder="e.g., Chase, Venmo, Cash App, Physical Wallet"
            />
            <p className="mt-1 text-xs text-slate-500">
              Link this account to a real wallet or bank
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Current Balance
            </label>
            <input
              type="number"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              step="0.01"
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-slate-700">
              Active account
            </label>
          </div>

          <div className="flex gap-3">
            <Link
              href="/accounts"
              className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-6">
          <button
            onClick={handleDelete}
            className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
