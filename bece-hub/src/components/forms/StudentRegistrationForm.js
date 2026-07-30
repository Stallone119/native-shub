"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase";
import { Field, inputClass, Spinner } from "./CoachRegistrationForm";

const GRADES = ["Basic 7", "Basic 8", "Basic 9"];

export default function StudentRegistrationForm({ onSuccess }) {
  const supabase = createClient();
  const [form, setForm] = useState({
    fullName: "",
    grade: "",
    school: "",
    parentName: "",
    parentWhatsapp: "",
    studentPhone: "",
    reason: "",
    heardFrom: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required.";
    if (!form.grade) e.grade = "Select your grade/class.";
    if (!form.parentName.trim()) e.parentName = "Parent's full name is required.";
    if (!form.parentWhatsapp.trim()) e.parentWhatsapp = "Parent's WhatsApp number is required.";
    if (!form.reason.trim()) e.reason = "Please tell us your reason for joining.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("pending_requests").insert({
        role: "student",
        status: "pending",
        full_name: form.fullName.trim(),
        grade: form.grade,
        school: form.school.trim() || null,
        parent_name: form.parentName.trim(),
        parent_whatsapp: form.parentWhatsapp.trim(),
        student_phone: form.studentPhone.trim() || null,
        reason: form.reason.trim(),
        heard_from: form.heardFrom.trim() || null,
        request_date: new Date().toISOString(),
      });

      if (error) throw new Error(error.message);

      toast.success("Registration received!");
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

      <Field label="Grade/Class" required error={errors.grade}>
        <select
          className={inputClass(errors.grade)}
          value={form.grade}
          onChange={(e) => setForm({ ...form, grade: e.target.value })}
        >
          <option value="">Select…</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Current School Name">
        <input
          className={inputClass()}
          value={form.school}
          onChange={(e) => setForm({ ...form, school: e.target.value })}
        />
      </Field>

      <Field label="Parent's Full Name" required error={errors.parentName}>
        <input
          className={inputClass(errors.parentName)}
          value={form.parentName}
          onChange={(e) => setForm({ ...form, parentName: e.target.value })}
        />
      </Field>

      <Field label="Parent's WhatsApp Phone Number" required error={errors.parentWhatsapp}>
        <input
          className={inputClass(errors.parentWhatsapp)}
          placeholder="+233 XX XXX XXXX"
          value={form.parentWhatsapp}
          onChange={(e) => setForm({ ...form, parentWhatsapp: e.target.value })}
        />
      </Field>

      <Field label="Your Phone Number (if different from parent)">
        <input
          className={inputClass()}
          value={form.studentPhone}
          onChange={(e) => setForm({ ...form, studentPhone: e.target.value })}
        />
      </Field>

      <Field label="Reason for Joining" required error={errors.reason}>
        <textarea
          rows={4}
          className={inputClass(errors.reason)}
          placeholder="Tell us why you want to join BECE Hub. What subjects do you need the most help with?"
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
        {submitting ? <Spinner /> : "Submit Registration"}
      </button>
    </form>
  );
}