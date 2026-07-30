"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, Clock, GraduationCap, Users, School, ClipboardList,
  BookOpen, BarChart3, Menu, X, LogOut,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase";
import LoadingSpinner from "@/components/LoadingSpinner";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/pending", label: "Pending Requests", icon: Clock, showBadge: true },
  { href: "/admin/students", label: "Students", icon: GraduationCap },
  { href: "/admin/parents", label: "Parents", icon: Users },
  { href: "/admin/coaches", label: "Coaches", icon: School },
  { href: "/admin/assignments", label: "Assignments", icon: ClipboardList },
  { href: "/admin/resources", label: "Resources", icon: BookOpen },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

function usePendingCount() {
  const [count, setCount] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    let channel;

    async function loadCount() {
      const { count: c, error } = await supabase
        .from("pending_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      if (!error) setCount(c || 0);
    }

    loadCount();

    channel = supabase
      .channel("pending-requests-badge")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pending_requests" },
        () => loadCount()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return count;
}

export default function AdminLayout({ children }) {
  const { user, profile, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pendingCount = usePendingCount();

  useEffect(() => {
    if (!loading && (!user || profile?.role !== "admin")) {
      router.replace("/login");
    }
  }, [loading, user, profile, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (loading || !user || profile?.role !== "admin") {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 sm:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed sm:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#eee4c0] flex flex-col transition-transform duration-200 sm:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <GraduationCap size={19} className="text-accent" strokeWidth={2.2} />
            </div>
            <span className="font-bold text-gray-900 leading-tight">BECE Hub</span>
          </div>
          <button className="sm:hidden text-gray-500" onClick={() => setSidebarOpen(false)}>
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 px-3 flex flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                style={{
                  background: active ? "#00663312" : "transparent",
                  color: active ? "#006633" : "#5a6b60",
                }}
              >
                <Icon size={17} />
                <span className="flex-1">{item.label}</span>
                {item.showBadge && pendingCount > 0 && (
                  <span className="bg-[#CE1126] text-white text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#eee4c0]">
          <button
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-400 hover:bg-gray-50"
          >
            <LogOut size={17} /> Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="sm:hidden flex items-center justify-between p-4 bg-white border-b border-[#eee4c0]">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-700">
            <Menu size={22} />
          </button>
          <span className="font-bold text-gray-900">Admin</span>
          <div className="w-[22px]" />
        </div>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}