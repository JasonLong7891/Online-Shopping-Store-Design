import { LoginForm } from "./login-form";
export const metadata = { title: "Sign in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen place-items-center bg-[#0f172a] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3 text-white">
          <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand to-ok font-extrabold">YS</span>
          <div><b className="block text-lg">YourStore Admin</b><span className="text-xs text-slate-400">Owners, managers and cashiers</span></div>
        </div>
        <LoginForm next={next ?? "/"} />
      </div>
    </div>
  );
}
