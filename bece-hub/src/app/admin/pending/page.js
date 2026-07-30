"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Check, X, Copy, ChevronDown, ChevronUp, Search, FileText, RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import LoadingSpinner from "@/components/LoadingSpinner";

const PAGE_SIZE = 20;

function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function genToken() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function PendingRequestsPage() {
  const supabase = createClient();
  const [tab, setTab] = useState("coaches"); // coaches | students | parents | approved | rejected
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState([]);
  const [approvedUsers, setApprovedUsers] = useState([]);
  const [rejectedRequests, setRejectedRequests] = useState([]);
  const [approveModal, setApproveModal] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [expandedRow, setExpandedRow] = useState(null);

  async function loadAll() {
    setLoading(true);
    const [{ data: pendingData }, { data: usersData }, { data: rejectedData }] = await Promise.all([
      supabase.from("pending_requests").select("*").eq("status", "pending"),
      supabase.from("users").select("*").neq("role", "admin").order("full_name"),
      supabase.from("pending_requests").select("*").eq("status", "rejected").order("request_date", { ascending: false }),
    ]);
    setPending(pendingData || []);
    setApprovedUsers(usersData || []);
    setRejectedRequests(rejectedData || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAll().catch((err) => {
      console.error(err);
      toast.error("Failed to load requests.");
      setLoading(false);
    });
  }, []);

  async function handleApprove(request) {
    try {
      const token = genToken();
      const whatsapp = request.whatsapp || request.parent_whatsapp || "";

      const newUser = {
        full_name: request.full_name,
        role: request.role,
        email: request.email || null,
        whatsapp,
        approved: true,
        magic_link_token: token,
        ...(request.role === "coach" ? { subjects: request.subjects, assigned_student_ids: [] } : {}),
        ...(request.role === "student" ? { grade: request.grade, school: request.school } : {}),
        ...(request.role === "parent" ? { linked_student_ids: [] } : {}),
      };

      const { data: insertedUser, error: insertError } = await supabase
        .from("users")
        .insert(newUser)
        .select()
        .single();
      if (insertError) throw new Error(insertError.message);

      const { error: updateError } = await supabase
        .from("pending_requests")
        .update({ status: "approved" })
        .eq("id", request.id);
      if (updateError) throw new Error(updateError.message);

      setPending((prev) => prev.filter((r) => r.id !== request.id));
      setApprovedUsers((prev) => [...prev, insertedUser]);
      setApproveModal({
        request,
        user: insertedUser,
        magicLink: `${window.location.origin}/verify/${token}`,
      });
      toast.success(`${request.full_name} approved.`);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to approve request.");
    }
  }

  async function handleReject(request) {
    try {
      const { error } = await supabase
        .from("pending_requests")
        .update({ status: "rejected", reject_reason: rejectReason || null })
        .eq("id", request.id);
      if (error) throw new Error(error.message);

      setPending((prev) => prev.filter((r) => r.id !== request.id));
      setRejectedRequests((prev) => [{ ...request, status: "rejected", reject_reason: rejectReason || null }, ...prev]);
      setRejectingId(null);
      setRejectReason("");
      toast.success(`${request.full_name} rejected.`);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to reject request.");
    }
  }

  async function handleRegenerateLink(user) {
    try {
      const token = genToken();
      const { error } = await supabase.from("users").update({ magic_link_token: token }).eq("id", user.id);
      if (error) throw new Error(error.message);
      setApprovedUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, magic_link_token: token } : u)));
      toast.success("New magic link generated.");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to regenerate link.");
    }
  }

  const coaches = useMemo(() => pending.filter((r) => r.role === "coach"), [pending]);
  const students = useMemo(() => pending.filter((r) => r.role === "student"), [pending]);
  const parents = useMemo(() => pending.filter((r) => r.role === "parent"), [pending]);

  if (loading) return <LoadingSpinner fullScreen />;

  const TABS = [
    { key: "coaches", label: "Coaches", count: coaches.length },
    { key: "students", label: "Students", count: students.length },
    { key: "parents", label: "Parents", count: parents.length },
    { key: "approved", label: "Approved", count: approvedUsers.length },
    { key: "rejected", label: "Rejected", count: rejectedRequests.length },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Pending Requests</h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">Review, approve, or reject applications.</p>

      <div className="flex flex-wrap gap-2 mb-5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="px-4 py-2 rounded-full text-sm font-semibold border-2 transition-colors"
            style={{
              background: tab === t.key ? "#006633" : "white",
              color: tab === t.key ? "white" : "#0D2818",
              borderColor: tab === t.key ? "#006633" : "#e6ddc0",
            }}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {tab === "coaches" && (
        <RequestTable
          rows={coaches}
          searchKeys={["full_name", "email", "whatsapp", "school"]}
          emptyMsg="No pending coach applications."
          columns={[
            { key: "full_name", label: "Name", sortable: true },
            { key: "email", label: "Email", sortable: true },
            { key: "whatsapp", label: "WhatsApp" },
            { key: "school", label: "School" },
            { key: "experience", label: "Experience" },
            {
              key: "subjects",
              label: "Subjects",
              render: (r) => (r.subjects || []).join(", "),
            },
            {
              key: "resume_url",
              label: "Resume",
              render: (r) =>
                r.resume_url ? (
                  
                    href={r.resume_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-primary font-semibold"
                  >
                    <FileText size={14} /> View
                  </a>
                ) : (
                  "—"
                ),
            },
            {
              key: "cover_letter",
              label: "Cover Letter",
              render: (r) => (
                <ExpandableText id={r.id} text={r.cover_letter} expandedRow={expandedRow} setExpandedRow={setExpandedRow} />
              ),
            },
            { key: "request_date", label: "Applied", sortable: true, render: (r) => fmtDate(r.request_date) },
          ]}
          onApprove={handleApprove}
          rejectingId={rejectingId}
          setRejectingId={setRejectingId}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          onReject={handleReject}
        />
      )}

      {tab === "students" && (
        <RequestTable
          rows={students}
          searchKeys={["full_name", "grade", "school", "parent_name", "parent_whatsapp"]}
          emptyMsg="No pending student registrations."
          columns={[
            { key: "full_name", label: "Name", sortable: true },
            { key: "grade", label: "Grade", sortable: true },
            { key: "school", label: "School" },
            { key: "parent_name", label: "Parent Name" },
            { key: "parent_whatsapp", label: "Parent WhatsApp" },
            {
              key: "reason",
              label: "Reason",
              render: (r) => (
                <ExpandableText id={r.id} text={r.reason} expandedRow={expandedRow} setExpandedRow={setExpandedRow} />
              ),
            },
            { key: "request_date", label: "Applied", sortable: true, render: (r) => fmtDate(r.request_date) },
          ]}
          onApprove={handleApprove}
          rejectingId={rejectingId}
          setRejectingId={setRejectingId}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          onReject={handleReject}
        />
      )}

      {tab === "parents" && (
        <RequestTable
          rows={parents}
          searchKeys={["full_name", "whatsapp", "email", "child_name", "child_grade"]}
          emptyMsg="No pending parent registrations."
          columns={[
            { key: "full_name", label: "Name", sortable: true },
            { key: "whatsapp", label: "WhatsApp" },
            { key: "email", label: "Email" },
            { key: "child_name", label: "Child's Name", sortable: true },
            { key: "child_grade", label: "Child's Grade", sortable: true },
            {
              key: "reason",
              label: "Reason",
              render: (r) => (
                <ExpandableText id={r.id} text={r.reason} expandedRow={expandedRow} setExpandedRow={setExpandedRow} />
              ),
            },
            { key: "request_date", label: "Applied", sortable: true, render: (r) => fmtDate(r.request_date) },
          ]}
          onApprove={handleApprove}
          rejectingId={rejectingId}
          setRejectingId={setRejectingId}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          onReject={handleReject}
        />
      )}

      {tab === "approved" && (
        <ApprovedTable rows={approvedUsers} onRegenerate={handleRegenerateLink} />
      )}

      {tab === "rejected" && <RejectedTable rows={rejectedRequests} />}

      {approveModal && (
        <ApproveModal data={approveModal} onClose={() => setApproveModal(null)} />
      )}
    </div>
  );
}

/* ---------- shared table state (search, sort, paginate) ---------- */

function useTableState(rows, searchKeys, pageSize = PAGE_SIZE) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) => searchKeys.some((k) => String(r[k] || "").toLowerCase().includes(q)));
  }, [rows, search, searchKeys]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return { search, setSearch, sortKey, sortDir, toggleSort, page: safePage, setPage, totalPages, paged, total: sorted.length };
}

function TableToolbar({ search, setSearch, page, setPage, totalPages, total }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
      <div className="relative w-full sm:w-64">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search…"
          className="w-full rounded-xl border-2 border-[#e6ddc0] focus:border-primary outline-none pl-9 pr-3 py-2 text-sm bg-[#FFFDF6]"
        />
      </div>
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <span>{total} result{total !== 1 ? "s" : ""}</span>
        <div className="flex items-center gap-1">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-2.5 py-1 rounded-lg border border-[#e6ddc0] disabled:opacity-40 font-semibold"
          >
            ‹
          </button>
          <span className="px-1">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="px-2.5 py-1 rounded-lg border border-[#e6ddc0] disabled:opacity-40 font-semibold"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

function SortHeader({ label, colKey, sortKey, sortDir, toggleSort, sortable }) {
  if (!sortable) return <th className="py-2 pr-4 font-semibold whitespace-nowrap">{label}</th>;
  const active = sortKey === colKey;
  return (
    <th className="py-2 pr-4 font-semibold whitespace-nowrap">
      <button onClick={() => toggleSort(colKey)} className="flex items-center gap-1">
        {label}
        {active ? (
          sortDir === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />
        ) : (
          <ChevronDown size={13} className="opacity-30" />
        )}
      </button>
    </th>
  );
}

function ExpandableText({ id, text, expandedRow, setExpandedRow }) {
  const isOpen = expandedRow === id;
  return (
    <div className="max-w-[220px]">
      <p className={isOpen ? "" : "truncate"}>{text}</p>
      <button
        onClick={() => setExpandedRow(isOpen ? null : id)}
        className="text-xs font-semibold text-primary flex items-center gap-0.5"
      >
        {isOpen ? "Show less" : "Show more"} <ChevronDown size={12} className={isOpen ? "rotate-180" : ""} />
      </button>
    </div>
  );
}

function RequestTable({
  rows, columns, searchKeys, emptyMsg, onApprove,
  rejectingId, setRejectingId, rejectReason, setRejectReason, onReject,
}) {
  const { search, setSearch, sortKey, sortDir, toggleSort, page, setPage, totalPages, paged, total } =
    useTableState(rows, searchKeys);

  if (rows.length === 0) return <p className="text-gray-500 text-sm">{emptyMsg}</p>;

  return (
    <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-4">
      <TableToolbar search={search} setSearch={setSearch} page={page} setPage={setPage} totalPages={totalPages} total={total} />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-[#eee4c0]">
              {columns.map((c) => (
                <SortHeader
                  key={c.key}
                  label={c.label}
                  colKey={c.key}
                  sortable={c.sortable}
                  sortKey={sortKey}
                  sortDir={sortDir}
                  toggleSort={toggleSort}
                />
              ))}
              <th className="py-2 pr-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((row) => (
              <tr key={row.id} className="border-b last:border-0 border-[#f4eed4] align-top">
                {columns.map((c) => (
                  <td key={c.key} className="py-3 pr-4">
                    {c.render ? c.render(row) : row[c.key] || "—"}
                  </td>
                ))}
                <td className="py-3 pr-4">
                  {rejectingId === row.id ? (
                    <div className="flex flex-col gap-2 min-w-[160px]">
                      <input
                        className="rounded-lg border border-[#e6ddc0] px-2 py-1 text-xs"
                        placeholder="Reason (optional)"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => onReject(row)}
                          className="text-xs font-bold text-white px-3 py-1.5 rounded-lg bg-[#CE1126]"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setRejectingId(null)}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#e6ddc0]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => onApprove(row)}
                        className="text-xs font-bold text-white px-3 py-1.5 rounded-lg bg-primary flex items-center gap-1"
                      >
                        <Check size={12} /> Approve
                      </button>
                      <button
                        onClick={() => {
                          setRejectingId(row.id);
                          setRejectReason("");
                        }}
                        className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#CE1126] text-[#CE1126] flex items-center gap-1"
                      >
                        <X size={12} /> Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ApprovedTable({ rows, onRegenerate }) {
  const { search, setSearch, sortKey, sortDir, toggleSort, page, setPage, totalPages, paged, total } = useTableState(
    rows,
    ["full_name", "email", "whatsapp", "role"]
  );

  if (rows.length === 0) return <p className="text-gray-500 text-sm">No approved users yet.</p>;

  return (
    <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-4">
      <TableToolbar search={search} setSearch={setSearch} page={page} setPage={setPage} totalPages={totalPages} total={total} />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-[#eee4c0]">
              <SortHeader label="Name" colKey="full_name" sortable sortKey={sortKey} sortDir={sortDir} toggleSort={toggleSort} />
              <SortHeader label="Role" colKey="role" sortable sortKey={sortKey} sortDir={sortDir} toggleSort={toggleSort} />
              <th className="py-2 pr-4 font-semibold">Contact</th>
              <th className="py-2 pr-4 font-semibold">Magic Link</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((u) => (
              <tr key={u.id} className="border-b last:border-0 border-[#f4eed4]">
                <td className="py-3 pr-4 font-semibold">{u.full_name}</td>
                <td className="py-3 pr-4 capitalize">{u.role}</td>
                <td className="py-3 pr-4">{u.email || u.whatsapp || "—"}</td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-2">
                    <CopyLinkButton link={`${typeof window !== "undefined" ? window.location.origin : ""}/verify/${u.magic_link_token}`} />
                    <button
                      onClick={() => onRegenerate(u)}
                      className="flex items-center gap-1 text-xs font-semibold text-gray-500"
                      title="Regenerate link"
                    >
                      <RefreshCw size={12} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RejectedTable({ rows }) {
  const { search, setSearch, page, setPage, totalPages, paged, total } = useTableState(rows, [
    "full_name",
    "role",
    "reject_reason",
  ]);

  if (rows.length === 0) return <p className="text-gray-500 text-sm">No rejected requests.</p>;

  return (
    <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-4">
      <TableToolbar search={search} setSearch={setSearch} page={page} setPage={setPage} totalPages={totalPages} total={total} />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-[#eee4c0]">
              <th className="py-2 pr-4 font-semibold">Name</th>
              <th className="py-2 pr-4 font-semibold">Role</th>
              <th className="py-2 pr-4 font-semibold">Reason</th>
              <th className="py-2 pr-4 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((r) => (
              <tr key={r.id} className="border-b last:border-0 border-[#f4eed4]">
                <td className="py-3 pr-4 font-semibold">{r.full_name}</td>
                <td className="py-3 pr-4 capitalize">{r.role}</td>
                <td className="py-3 pr-4">{r.reject_reason || "—"}</td>
                <td className="py-3 pr-4">{fmtDate(r.request_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CopyLinkButton({ link }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg border border-[#e6ddc0] text-primary"
    >
      <Copy size={12} /> {copied ? "Copied!" : "Copy link"}
    </button>
  );
}

function ApproveModal({ data, onClose }) {
  const { request, user, magicLink } = data;
  const [copied, setCopied] = useState(false);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="rounded-2xl bg-white p-7 max-w-md w-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Check size={20} className="text-primary" />
          </div>
          <div>
            <div className="font-bold text-gray-900">{request.full_name} approved</div>
            <div className="text-xs text-gray-400 capitalize">Role: {request.role}</div>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-3">
          Copy this link and send via WhatsApp to <b>{user.whatsapp || "—"}</b>:
        </p>
        <div className="bg-background rounded-xl px-4 py-3 text-sm font-mono break-all mb-3 text-gray-900">
          {magicLink}
        </div>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(magicLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl border-2 border-primary text-primary w-full justify-center mb-3"
        >
          <Copy size={14} /> {copied ? "Copied!" : "Copy Link"}
        </button>
        <button onClick={onClose} className="w-full py-2 text-sm font-semibold text-gray-500">
          Close
        </button>
      </div>
    </div>
  );
}