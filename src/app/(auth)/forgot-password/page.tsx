import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "@/features/auth/forms";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password" subtitle="Enter your email. If an account exists, we will send a reset link.">
      <ForgotForm />
    </AuthCard>
  );
}
