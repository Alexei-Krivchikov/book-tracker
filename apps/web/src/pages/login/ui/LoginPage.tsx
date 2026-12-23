import { AuthForm } from "@features/auth/ui/AuthForm";

export const LoginPage = () => {
  return (
    <div className="flex min-h-[65vh] flex-1 items-center justify-center bg-background font-sans">
      <main className="w-full max-w-md border bg-card p-8 rounded-xl">
        <AuthForm />
      </main>
    </div>
  );
};
