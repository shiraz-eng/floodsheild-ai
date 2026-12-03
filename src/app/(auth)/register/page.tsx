import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/features/auth/forms";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create an account"
      subtitle="Citizens and donors can register here. You will confirm your email before signing in."
      footer="Registration never grants staff access. Use only fictional data in this demonstration."
    >
      <RegisterForm />
    </AuthCard>
  );
}
