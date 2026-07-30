"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, TrendingUp, Activity, Clock, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase";
import LoadingSpinner from "@/components/LoadingSpinner";

function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminDashboardPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeThisWeek: 0,
    averageScore: 0,
    pendingCount: 0,
  });
  const [recentPending, setRecentPending] = useState([]);
  const [atRisk, setAtRisk] = useState([]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const [
        { count: totalStudents },
        { data: recentLogs },
        { data: monthLogs },
        { count: pendingCount },
        { data: recentPendingData },
        { data: allStudents },
        { data: allLogsForRisk },
      ] = await Promise.all([
        supabase.from("users").select("*", { count: "exact", head: true }).eq("role", "student").eq("approved", true),
        supabase.from("daily_logs").select("student_id").gte("date", sevenDaysAgo),
        supabase.from("daily_logs").select("score_percent").gte("date", thirtyDaysAgo),
        supabase.from("pending_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase
          .from("pending_requests")
          .select("*")
          .eq("status", "pending")
          .order("request_date", { ascending: false })
          .limit(5),
        supabase.from("users").select("id, full_name").eq("role", "student").eq("approved", true),
        supabase.from("daily_logs").select("student_id, score_percent"),
      ]);

      if (!isMounted) return;

      const activeThisWeek = new Set((recentLogs || []).map((l) => l.student_id)).size;
      const averageScore =
        monthLogs && monthLogs.length
          ? Math.round(monthLogs.reduce((sum, l) => sum + (l.score_percent || 0), 0) / monthLogs.length)
          : 0;

      const perStudent = {};
      (allLogsForRisk || []).forEach((l) => {
        if (!perStudent[l.student_id]) perStudent[l.student_id] = [];
        perStudent[l.student_id].push(l.score_percent || 0);
      });

      const riskList = (allStudents || [])
        .map((s) => {
          const scores = perStudent[s.id] || [];
          const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
          return { ...s, avg };
        })
        .filter((s) => s.avg !== null && s.avg < 40)
        .sort((a, b) => a.avg - b.avg);

      setStats({
        totalStudents: totalStudents || 0,
        activeThisWeek,
        averageScore,
        pendingCount: pendingCount || 0,
      });
      setRecentPending(recentPendingData || []);
      setAtRisk(riskList);
      setLoading(false);
    }

    load().catch((err) => {
      console.error("Failed to load admin dashboard:", err);
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: "inherit" }}>
        Overview
      </h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">A snapshot of BECE Progress Hub right now.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Students" value={stats.totalStudents} icon={Users} />
        <StatCard label="Active This Week" value={stats.activeThisWeek} icon={Activity} />
        <StatCard label="Avg. Score (30d)" value={`${stats.averageScore}%`} icon={TrendingUp} />
        <StatCard label="Pending Requests" value={stats.pendingCount} icon={Clock} accent />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Recent pending requests</h2>
            <Link href="/admin/pending" className="text-sm font-semibold text-primary">
              View all →
            </Link>
          </div>
          {recentPending.length === 0 ? (
            <p className="text-sm text-gray-500">No pending requests right now.</p>
          ) : (
            <div className="space-y-3">
              {recentPending.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-semibold text-gray-900">{r.full_name}</div>
                    <div className="text-xs text-gray-500">
                      {r.role} · {fmtDate(r.request_date)}
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F9A82525] text-[#8a5c00]">
                    pending
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-red-600" />
            <h2 className="font-bold text-gray-900">Students at risk (avg &lt; 40%)</h2>
          </div>
          {atRisk.length === 0 ? (
            <p className="text-sm text-gray-500">No students currently below the risk threshold.</p>
          ) : (
            <div className="space-y-3">
              {atRisk.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-900">{s.full_name}</span>
                  <span className="text-xs font-bold text-red-600">{Math.round(s.avg)}% avg</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-4">
      <Icon size={18} className={accent ? "text-[#CE1126]" : "text-primary"} />
      <div className="text-2xl font-bold mt-2 text-gray-900">{value}</div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
    </div>
  );
}