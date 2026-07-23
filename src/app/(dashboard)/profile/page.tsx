"use client";

import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";

const TIMEOUT_OPTIONS = [
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "1 hour" },
  { value: 120, label: "2 hours" },
  { value: 240, label: "4 hours" },
  { value: 480, label: "8 hours" },
  { value: 1440, label: "24 hours" },
];

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionTimeout, setSessionTimeout] = useState(30);
  const [savingTimeout, setSavingTimeout] = useState(false);
  const [timeoutMessage, setTimeoutMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const today = new Date().toISOString().split("T")[0];
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const [statementStart, setStatementStart] = useState(firstOfMonth);
  const [statementEnd, setStatementEnd] = useState(today);
  const [statementLoading, setStatementLoading] = useState(false);
  type Tx = {
    id: string;
    type: string;
    amount: number;
    description: string;
    date: string;
    notes?: string;
    category?: { name: string } | null;
    financialAccount?: { name: string } | null;
  };
  const [statementData, setStatementData] = useState<Tx[] | null>(null);
  const [printing, setPrinting] = useState(false);
  const statementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session?.user?.name) {
      setName(session.user.name);
    }
    if (session?.user?.sessionTimeout) {
      setSessionTimeout(session.user.sessionTimeout);
    }
  }, [session?.user?.name, session?.user?.sessionTimeout]);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((d) => setSessionCount(d.data?.length || 0));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const data = await res.json();

      if (data.success) {
        await update({ name });
        setMessage({ type: "success", text: "Profile updated." });
      } else {
        setMessage({ type: "error", text: data.error || "Failed to update." });
      }
    } catch {
      setMessage({ type: "error", text: "Something went wrong." });
    } finally {
      setSaving(false);
    }
  }

  async function handleTimeoutSave() {
    setSavingTimeout(true);
    setTimeoutMessage(null);

    try {
      const res = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionTimeout: sessionTimeout }),
      });

      const data = await res.json();

      if (data.success) {
        await update({ sessionTimeout: sessionTimeout });
        setTimeoutMessage({ type: "success", text: "Inactivity timeout updated." });
      } else {
        setTimeoutMessage({ type: "error", text: data.error || "Failed to update." });
      }
    } catch {
      setTimeoutMessage({ type: "error", text: "Something went wrong." });
    } finally {
      setSavingTimeout(false);
    }
  }

  async function fetchStatement() {
    setStatementLoading(true);
    setStatementData(null);
    try {
      const params = new URLSearchParams({
        startDate: statementStart,
        endDate: statementEnd,
      });
      const res = await fetch(`/api/transactions?${params}`);
      const data = await res.json();
      setStatementData(data.data || []);
    } catch {
      setStatementData([]);
    } finally {
      setStatementLoading(false);
    }
  }

  function printStatement() {
    setPrinting(true);

    setTimeout(() => {
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        setPrinting(false);
        return;
      }

      const userName = session?.user?.name || "User";
      const userEmail = session?.user?.email || "";
      const startStr = new Date(statementStart).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
      const endStr = new Date(statementEnd).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
      const generatedStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
      const txCount = (statementData || []).length;

      const incomeRows = (statementData || [])
        .filter((tx) => tx.type === "income")
        .map(
          (tx) => `
          <tr>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:12px">${new Date(tx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:12px">${tx.description}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px">${tx.category?.name || "—"}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;color:#059669;font-size:12px;font-weight:600">GH₵ ${Number(tx.amount).toFixed(2)}</td>
          </tr>`
        )
        .join("");

      const expenseRows = (statementData || [])
        .filter((tx) => tx.type === "expense")
        .map(
          (tx) => `
          <tr>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:12px">${new Date(tx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:12px">${tx.description}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px">${tx.category?.name || "—"}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;color:#dc2626;font-size:12px;font-weight:600">GH₵ ${Number(tx.amount).toFixed(2)}</td>
          </tr>`
        )
        .join("");

      const net = totalIncome - totalExpense;

      printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Ledgr Financial Statement</title>
  <style>
    @page { margin: 20mm 15mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; color: #0f172a; line-height: 1.4; }
    .header-bar { background: #0f172a; color: white; padding: 24px 32px; margin: -20mm -15mm 24px -15mm; }
    .header-bar h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
    .header-bar .subtitle { font-size: 11px; color: #94a3b8; margin-top: 2px; text-transform: uppercase; letter-spacing: 1px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }
    .meta-card { padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 6px; }
    .meta-card .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 2px; }
    .meta-card .value { font-size: 13px; font-weight: 600; color: #0f172a; }
    .summary-box { display: flex; gap: 16px; margin-bottom: 28px; }
    .summary-item { flex: 1; padding: 14px 16px; border-radius: 6px; text-align: center; }
    .summary-item .s-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .summary-item .s-value { font-size: 20px; font-weight: 700; }
    .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; padding: 8px 8px 6px 8px; border-bottom: 2px solid #0f172a; margin-bottom: 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { padding: 6px 8px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; border-bottom: 1px solid #cbd5e1; font-weight: 600; }
    th:last-child { text-align: right; }
    .empty-row td { padding: 16px 8px; text-align: center; color: #94a3b8; font-size: 12px; border-bottom: 1px solid #e2e8f0; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; }
    .stamp { margin-top: 32px; display: flex; justify-content: flex-end; }
    .stamp-box { border: 2px solid #0f172a; border-radius: 6px; padding: 12px 20px; text-align: center; }
    .stamp-box .stamp-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; }
    .stamp-box .stamp-date { font-size: 12px; font-weight: 600; color: #0f172a; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="header-bar">
    <h1>Financial Statement</h1>
    <div class="subtitle">Ledgr &mdash; Personal Finance Tracker</div>
  </div>

  <div class="meta-grid">
    <div class="meta-card">
      <div class="label">Account Holder</div>
      <div class="value">${userName}</div>
    </div>
    <div class="meta-card">
      <div class="label">Email</div>
      <div class="value">${userEmail}</div>
    </div>
    <div class="meta-card">
      <div class="label">Statement Period</div>
      <div class="value">${startStr} &ndash; ${endStr}</div>
    </div>
    <div class="meta-card">
      <div class="label">Total Transactions</div>
      <div class="value">${txCount}</div>
    </div>
  </div>

  <div class="summary-box">
    <div class="summary-item" style="background:#ecfdf5;border:1px solid #d1fae5;">
      <div class="s-label" style="color:#059669;">Total Income</div>
      <div class="s-value" style="color:#047857;">GH₵ ${totalIncome.toFixed(2)}</div>
    </div>
    <div class="summary-item" style="background:#fef2f2;border:1px solid #fecaca;">
      <div class="s-label" style="color:#dc2626;">Total Expenses</div>
      <div class="s-value" style="color:#b91c1c;">GH₵ ${totalExpense.toFixed(2)}</div>
    </div>
    <div class="summary-item" style="background:#f8fafc;border:1px solid #e2e8f0;">
      <div class="s-label" style="color:#475569;">Net Position</div>
      <div class="s-value" style="color:${net >= 0 ? "#047857" : "#b91c1c"};">GH₵ ${net.toFixed(2)}</div>
    </div>
  </div>

  <div class="section-title">Income</div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Description</th>
        <th>Category</th>
        <th style="text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${incomeRows || '<tr class="empty-row"><td colspan="4">No income recorded in this period</td></tr>'}
    </tbody>
  </table>

  <div class="section-title">Expenses</div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Description</th>
        <th>Category</th>
        <th style="text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${expenseRows || '<tr class="empty-row"><td colspan="4">No expenses recorded in this period</td></tr>'}
    </tbody>
  </table>

  <div class="stamp">
    <div class="stamp-box">
      <div class="stamp-label">Statement Generated</div>
      <div class="stamp-date">${generatedStr}</div>
    </div>
  </div>

  <div class="footer">
    <span>Ledgr Financial Statement &mdash; Confidential</span>
    <span>Generated on ${generatedStr}</span>
  </div>
</body>
</html>`);
      printWindow.document.close();
      printWindow.print();
      setPrinting(false);
    }, 50);
  }

  const totalIncome = Number(
    statementData
      ?.filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0) ?? 0
  );
  const totalExpense = Number(
    statementData
      ?.filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0) ?? 0
  );

  return (
    <div className="max-w-2xl">
      {!printing && (
        <>
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
            <p className="text-slate-600">Manage your account settings</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-16 overflow-hidden rounded-full bg-slate-200">
                <img
                  src="/praying.jpg"
                  alt="profile"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-semibold text-slate-900">{session?.user?.name || "Unnamed User"}</p>
                <p className="text-sm text-slate-500">{session?.user?.email}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
                  Display Name
                </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={session?.user?.email || ""}
              disabled
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-500 cursor-not-allowed"
            />
          </div>

          {message && (
            <div
              className={`rounded-lg p-4 text-sm border ${
                message.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-red-50 text-red-700 border-red-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">Security</h2>
        <p className="text-sm text-slate-500 mb-4">Configure automatic logout for inactivity</p>

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Auto-logout after inactivity
            </label>
            <select
              value={sessionTimeout}
              onChange={(e) => setSessionTimeout(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              {TIMEOUT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleTimeoutSave}
            disabled={savingTimeout}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {savingTimeout ? "Saving..." : "Save"}
          </button>
        </div>

        {timeoutMessage && (
          <div
            className={`mt-3 rounded-lg p-3 text-sm border ${
              timeoutMessage.type === "success"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            {timeoutMessage.text}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Sessions</h2>
            <p className="text-sm text-slate-500">
              {sessionCount} active session{sessionCount !== 1 ? "s" : ""}
            </p>
          </div>
          <Link
            href="/sessions"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Manage Sessions
          </Link>
        </div>
      </div>
      </>
      )}

      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">Financial Statement</h2>
        <p className="text-sm text-slate-500 mb-4">Generate and print a statement for any period</p>

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
            <input
              type="date"
              value={statementStart}
              onChange={(e) => setStatementStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
            <input
              type="date"
              value={statementEnd}
              onChange={(e) => setStatementEnd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
          <button
            onClick={fetchStatement}
            disabled={statementLoading}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {statementLoading ? "Loading..." : "Generate"}
          </button>
        </div>
      </div>

      {statementData && !printing && (
        <div ref={statementRef} className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <div className="mb-4 flex gap-4">
            <div className="flex-1 rounded-lg bg-emerald-50 p-4 border border-emerald-200">
              <p className="text-sm text-emerald-600 font-medium">Income</p>
              <p className="text-xl font-bold text-emerald-700">GH₵ {totalIncome.toFixed(2)}</p>
            </div>
            <div className="flex-1 rounded-lg bg-red-50 p-4 border border-red-200">
              <p className="text-sm text-red-600 font-medium">Expenses</p>
              <p className="text-xl font-bold text-red-700">GH₵ {totalExpense.toFixed(2)}</p>
            </div>
            <div className="flex-1 rounded-lg bg-slate-50 p-4 border border-slate-200">
              <p className="text-sm text-slate-600 font-medium">Net</p>
              <p className={`text-xl font-bold ${totalIncome - totalExpense >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                GH₵ {(totalIncome - totalExpense).toFixed(2)}
              </p>
            </div>
          </div>

          {statementData.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No transactions in this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left">
                    <th className="pb-2 font-medium text-slate-600">Date</th>
                    <th className="pb-2 font-medium text-slate-600">Description</th>
                    <th className="pb-2 font-medium text-slate-600">Category</th>
                    <th className="pb-2 font-medium text-slate-600">Account</th>
                    <th className="pb-2 font-medium text-slate-600 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {statementData.map((tx) => (
                    <tr key={tx.id} className="border-b border-slate-100">
                      <td className="py-2 text-slate-700">
                        {new Date(tx.date).toLocaleDateString()}
                      </td>
                      <td className="py-2 text-slate-900 font-medium">{tx.description}</td>
                      <td className="py-2 text-slate-600">{tx.category?.name || "—"}</td>
                      <td className="py-2 text-slate-600">{tx.financialAccount?.name || "—"}</td>
                      <td className={`py-2 text-right font-medium ${tx.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                        {tx.type === "income" ? "+" : "−"} GH₵ {Number(tx.amount).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              onClick={printStatement}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Print Statement
            </button>
          </div>
        </div>
      )}

      {!printing && (
        <div className="mt-6 mb-12">
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            Log Out
          </button>
        </div>
      )}
    </div>
  );
}
