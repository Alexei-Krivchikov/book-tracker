import { AuthForm } from "@features/auth/ui/AuthForm";
import type { Locale } from "@shared/config/locale";

export const LoginPage = ({ locale }: { locale: Locale }) => {
  return (
    <main className="showcase-width flex flex-1 items-start justify-center py-8 sm:py-12">
      <div className="paper-panel w-full max-w-[400px] p-4 sm:p-6">
        <AuthForm key={locale} locale={locale} />
      </div>
    </main>
  );
};
