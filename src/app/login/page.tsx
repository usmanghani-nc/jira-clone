import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Suspense fallback={<p className="text-sm text-jira-muted">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
