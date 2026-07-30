"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, Users, School } from "lucide-react";
import StudentRegistrationForm from "@/components/forms/StudentRegistrationForm";
import ParentRegistrationForm from "@/components/forms/ParentRegistrationForm";
import CoachRegistrationForm from "@/components/forms/CoachRegistrationForm";

const ROLES = [
  { key: "student", label: "I am a Student", icon: GraduationCap },
  { key: "parent", label: "I am a Parent", icon: Users },
  { key: "coach", label: "I am a Coach", icon: School },
];

export default function RequestAccessPage() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <GraduationCap size={28} className="text-primary" />
          </div>
          <h1 className="mt-5 text-xl font-bold text-gray-900">Request received</h1>
          <p className="mt-2 text-gray-600 leading-relaxed">{submitted}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white w-full"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary mb-6"
        >
          <ArrowLeft size={16} /> Back
        </Link>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Request Access to BECE Hub
        </h1>
        <p className="mt-2 text-gray-600">
          Tell us who you are to get started with the right registration form.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = selectedRole === r.key;
            return (
              <button
                key={r.key}
                onClick={() => setSelectedRole(r.key)}
                className={`rounded-2xl border-2 p-6 flex flex-col items-center gap-3 bg-white transition-colors ${
                  active ? "border-primary" : "border-[#e6ddc0] hover:border-primary/50"
                }`}
              >
                <Icon size={26} className="text-primary" />
                <span className="font-semibold text-gray-900 text-center">{r.label}</span>
              </button>
            );
          })}
        </div>

        {selectedRole && (
          <div className="mt-8 rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-6 sm:p-8">
            <button
              onClick={() => setSelectedRole(null)}
              className="text-xs font-semibold text-primary mb-5"
            >
              ← Choose a different role
            </button>

            {selectedRole === "student" && (
              <StudentRegistrationForm
                onSuccess={() =>
                  setSubmitted(
                    "Your registration has been received. The admin will verify your details and send the access link to your parent's WhatsApp. This usually takes 24-48 hours."
                  )
                }
              />
            )}
            {selectedRole === "parent" && (
              <ParentRegistrationForm
                onSuccess={() =>
                  setSubmitted(
                    "Your registration has been received. The admin will verify your details and send the access link to your WhatsApp. This usually takes 24-48 hours."
                  )
                }
              />
            )}
            {selectedRole === "coach" && (
              <CoachRegistrationForm
                onSuccess={() =>
                  setSubmitted(
                    "Application received! The admin will contact you via WhatsApp within 48 hours."
                  )
                }
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}