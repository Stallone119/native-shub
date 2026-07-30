"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Upload, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase";

const SUBJECTS = ["Mathematics", "English", "Integrated Science", "Social Studies"];
const EXPERIENCE_OPTIONS = ["Less than 1 year", "1-3 years", "3-5 years", "5+ years"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export default function CoachRegistrationForm({ onSuccess }) {
  const supabase = createClient();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    whatsapp: "",
    school: "",
    experience: "",
    subjects: [],
    coverLetter: "",
    heardFrom: "",
  });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [fileError, setFileError] = useState("");

  function toggleSubject(subject) {
    setForm((prev) => {
      if (subject === "All") {
        const allSelected = prev.subjects.includes("All");
        return { ...prev, subjects: allSelected ? [] : ["All", ...SUBJECTS] };
      }
      const has = prev.subjects.includes(subject);
      const next = has
        ? prev.subjects.filter((s) => s !== subject)
        : [...prev.subjects.filter((s) => s !== "All"), subject];
      return { ...prev, subjects: next };
    });
  }

  function handleFileChange(e) {
    const f = e.target.files?.[0];
    setFileError("");
    if (!f) {
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(f.type)) {
      setFileError("Only PDF or Word documents are allowed.");
      setFile(null);
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setFileError("File must be 5MB or smaller.");
      setFile(null);
      return;
    }
    setFile(f);
  }

  function validate() {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address.";
    if (!form.whatsapp.trim()) e.whatsapp = "WhatsApp number is required.";
    if (!form.experience) e.experience = "Select your teaching experience.";
    if (form.subjects.length === 0) e.subjects = "Select at least one subject.";
    if (!file) e.resume = "Resume/CV is required.";
    if (!form.coverLetter.trim()) e.coverLetter = "Cover letter is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (fileError) return;
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `coach-resumes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw new Error(`Resume upload failed: ${uploadError.message}`);

      const {
        data: { publicUrl },
      } = supabase.storage.from("resumes").getPublicUrl(filePath);

      const { error: insertError } = await supabase.from("pending_requests").insert({
        role: "coach",
        status: "pending",
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        whatsapp: form.whatsapp.trim(),
        school: form.school.trim() || null,
        experience: form.experience,
        subjects: form.subjects,
        resume_url: publicUrl,
        cover_letter: form.coverLetter.trim(),
        heard_from: form.heardFrom.trim() || null,
        request_date: new Date().toISOString(),
      });

      if (insertError) throw new Error(insertError.message);

      toast.success("Application received! The admin will contact you via WhatsApp within 48 hours.");
      onSuccess();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field label="Full Name" required error={errors.fullName}>
        <input
          className={inputClass(errors.fullName)}
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        />
      </Field>

      <Field label="Valid Email Address" required error={errors.email}>
        <input
          type="email"
          className={inputClass(errors.email)}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </Field>

      <Field label="WhatsApp Phone Number" required error={errors.whatsapp}>
        <input
          className={inputClass(errors.whatsapp)}
          placeholder="+233 XX XXX XXXX"
          value={form.whatsapp}
          onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
        />
      </Field>

      <Field label="Current School or Institution">
        <input
          className={inputClass()}
          value={form.school}
          onChange={(e) => setForm({ ...form, school: e.target.value })}
        />
      </Field>

      <Field label="Teaching Experience" required error={errors.experience}>
        <select
          className={inputClass(errors.experience)}
          value={form.experience}
          onChange={(e) => setForm({ ...form, experience: e.target.value })}
        >
          <option value="">Select…</option>
          {EXPERIENCE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Subjects You Can Coach" required error={errors.subjects}>
        <div className="flex flex-wrap gap-2">
          {[...SUBJECTS, "All"].map((s) => {
            const checked = form.subjects.includes(s);
            return (
              <label
                key={s}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 cursor-pointer text-sm font-medium transition-colors ${
                  checked ? "bg-primary text-white border-primary" : "border-[#e6ddc0] text-gray-900"
                }`}
              >
                <input type="checkbox" className="hidden" checked={checked} onChange={() => toggleSubject(s)} />
                {s}
              </label>
            );
          })}
        </div>
      </Field>

      <Field label="Resume/CV Upload (PDF or Word, max 5MB)" required error={errors.resume || fileError}>
        <label className="flex items-center gap-2 rounded-xl border-2 border-dashed border-[#e6ddc0] px-4 py-3 cursor-pointer text-sm text-gray-700 hover:border-primary transition-colors">
          <Upload size={16} className="text-primary shrink-0" />
          <span className="truncate flex items-center gap-1.5">
            {file ? (
              <>
                <FileText size={14} /> {file.name}
              </>
            ) : (
              "Choose file…"
            )}
          </span>
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>
      </Field>

      <Field label="Cover Letter" required error={errors.coverLetter}>
        <textarea
          rows={4}
          className={inputClass(errors.coverLetter)}
          placeholder="Tell us why you want to join BECE Hub as a coach and how you can help students succeed"
          value={form.coverLetter}
          onChange={(e) => setForm({ ...form, coverLetter: e.target.value })}
        />
      </Field>

      <Field label="How did you hear about us?">
        <input
          className={inputClass()}
          value={form.heardFrom}
          onChange={(e) => setForm({ ...form, heardFrom: e.target.value })}
        />
      </Field>

      <button
        type="submit"
        disabled={submitting}
        className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {submitting ? <Spinner /> : "Submit Application"}
      </button>
    </form>
  );
}

/* shared small helpers used across all three forms */
export function Field({ label, required, error, children }) {
  return (
    <label className="block mb-4">
      <span className="block text-sm font-semibold mb-1.5 text-gray-900">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {error && <span className="block text-xs font-medium text-red-600 mt-1">{error}</span>}
    </label>
  );
}

export function inputClass(error) {
  return `w-full rounded-xl border-2 ${
    error ? "border-red-400" : "border-[#e6ddc0]"
  } focus:border-primary outline-none px-4 py-2.5 bg-[#FFFDF6] text-gray-900 placeholder:text-gray-400 transition-colors`;
}

export function Spinner() {
  return (
    <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
  );
}