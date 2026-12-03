import type { Metadata } from "next";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "회원가입 · 팩트알림" };

export default function SignupPage() {
  return <SignupForm />;
}
