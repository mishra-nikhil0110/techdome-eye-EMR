import { AcuityChart } from '@/features/session/acuity-chart';
import { LoginForm } from '@/features/session/login-form';

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col justify-center px-8 sm:px-16 xl:px-28">
        <h1 className="text-3xl font-semibold tracking-tight">Techdome Eye EMR</h1>
        <p className="mt-2 text-muted">Sign in to open your console.</p>
        <LoginForm />
      </main>
      <AcuityChart />
    </div>
  );
}
