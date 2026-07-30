"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase";
import { Field, inputClass, Spinner } from "./CoachRegistrationForm";

const GRADES = ["Basic 7", "Basic 8", "Basic 9"];

export default function ParentRegistrationForm({ onSuccess }) {
  const supabase = createClient();
  const [form, setForm] = useState({
    fullName: "",
    whatsapp: "",
    email: "",
    childName: "",
    childGrade: "",
    childSchool: "",
    numChildren: 1,
    reason: "",
    heardFrom: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Your full name is required.";
    if (!form.whatsapp.trim()) e.whatsapp = "Your WhatsApp number is required.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address.";
    if (!form.childName.trim()) e.childName = "Child's full name is required.";
    if (!form.childGrade) e.childGrade = "Select your child's grade/class.";
    if (!form.reason.trim()) e.reason = "Please tell us your reason for joining.";
    if (!form.numChildren || Number(form.numChildren) < 1) e.numChildren = "Must be at least 1.";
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
        role: "parent",
        status: "pending",
        full_name: form.fullName.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim() || null,
        child_name: form.childName.trim(),
        child_grade: form.childGrade,
        child_school: form.childSchool.trim() || null,
        num_children: Number(form.numChildren),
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
      <Field label="Your Full Name" required error={errors.fullName}>
        <input
          className={inputClass(errors.fullName)}
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        />
      </Field>

      <Field label="Your WhatsApp Phone Number" required error={errors.whatsapp}>
        <input
          className={inputClass(errors.whatsapp)}
          placeholder="+233 XX XXX XXXX"
          value={form.whatsapp}
          onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
        />
      </Field>

      <Field label="Your Email Address" error={errors.email}>
        <input
          type="email"
          className={inputClass(errors.email)}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </Field>

      <Field label="Child's Full Name" required error={errors.childName}>
        <input
          className={inputClass(errors.childName)}
          value={form.childName}
          onChange={(e) => setForm({ ...form, childName: e.target.value })}
        />
      </Field>

      <Field label="Child's Grade/Class" required error={errors.childGrade}>
        <select
          className={inputClass(errors.childGrade)}
          value={form.childGrade}
          onChange={(e) => setForm({ ...form, childGrade: e.target.value })}
        >
          <option value="">Select…</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Child's School">
        <input
          className={inputClass()}
          value={form.childSchool}
          onChange={(e) => setForm({ ...form, childSchool: e.target.value })}
        />
      </Field>

      <Field label="How many children do you want to register?" error={errors.numChildren}>
        <input
          type="number"
          min={1}
          className={inputClass(errors.numChildren)}
          value={form.numChildren}
          onChange={(e) => setForm({ ...form, numChildren: e.target.value })}
        />
      </Field>

      <Field label="Reason for Joining" required error={errors.reason}>
        <textarea
          rows={4}
          className={inputClass(errors.reason)}
          placeholder="What challenges is your child facing with their studies? How do you hope BECE Hub will help?"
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