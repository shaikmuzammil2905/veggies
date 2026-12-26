"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Server, XCircle } from "lucide-react";
import { useApp } from "./AppProvider";

interface IntegrationCard {
  provider: string;
  name: string;
  connected: boolean;
  configured: boolean;
  message: string;
}

interface SyncLogRow {
  id: string;
  provider: string;
  entityType: string;
  entityId: string;
  status: string;
  message?: string | null;
  createdAt: string;
}

export function AdminIntegrationsTab() {
  const { showToast } = useApp();
  const [integrations, setIntegrations] = useState<IntegrationCard[]>([]);
  const [logs, setLogs] = useState<SyncLogRow[]>([]);
  const [pendingRetries, setPendingRetries] = useState(0);
  const [checkedAt, setCheckedAt] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/integrations", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setIntegrations(data.integrations || []);
        setLogs(data.logs || []);
        setPendingRetries(data.pendingRetries || 0);
        setCheckedAt(data.checkedAt || "");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = async (action: "TEST_CONNECTION" | "SYNC_AIRTABLE" | "RETRY_JOBS") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (action === "SYNC_AIRTABLE") {
        showToast(
          data.ok ? "Airtable sync completed!" : "Airtable sync finished with warnings",
          data.ok ? "success" : "error"
        );
      } else if (action === "RETRY_JOBS") {
        showToast(`Retried ${data.retried || 0} queued sync job(s).`);
      } else {
        showToast("Connection checks refreshed.");
      }
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
            <Server className="w-6 h-6 text-[#478D19]" />
            Integrations &amp; System Monitoring
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Verified live status for Primary Database, Airtable, AWS S3, AWS EC2, Mapbox &amp; Real-Time Sync.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleAction("TEST_CONNECTION")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#DCE8CF] px-3.5 py-2 text-xs font-bold text-[#1B2418] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} />
            Test Connections
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleAction("SYNC_AIRTABLE")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#478D19] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Sync Airtable Now
          </button>
          {pendingRetries > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAction("RETRY_JOBS")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Retry Queue ({pendingRetries})
            </button>
          )}
        </div>
      </div>

      {checkedAt && (
        <p className="text-[11px] text-gray-500">
          Last verified: {new Date(checkedAt).toLocaleString("en-IN")}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <div
            key={item.provider}
            className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-2 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sm text-[#1B2418]">{item.name}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  item.connected
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {item.connected ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <XCircle className="w-3 h-3" />
                )}
                {item.connected ? "CONNECTED" : "DISCONNECTED"}
              </span>
            </div>
            <p className="text-xs text-gray-600">{item.message}</p>
            <p className="text-[10px] text-gray-400">
              Configured: {item.configured ? "Yes" : "No"}
            </p>
          </div>
        ))}
      </div>

      {/* Sync Logs */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
        <h2 className="font-bold text-sm text-[#1B2418]">Recent Synchronization Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAFCF7] text-[#5C6B57]">
              <tr>
                <th className="p-2.5">Time</th>
                <th className="p-2.5">Provider</th>
                <th className="p-2.5">Table / Entity</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3FAEB]">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-2.5 text-gray-500">
                    {new Date(l.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="p-2.5 font-bold">{l.provider}</td>
                  <td className="p-2.5">{l.entityType}</td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        l.status === "SUCCESS"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="p-2.5 text-gray-600">{l.message || "–"}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-400">
                    No synchronization logs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
