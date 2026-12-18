import { ShoppingBag } from "lucide-react";
import { LoginForm } from "./login-form";
export const metadata = { title: "Sign in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-white p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_0%,#fef9c3_0%,rgba(255,255,255,0)_70%)]" aria-hidden />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow-lg"><ShoppingBag className="size-7" strokeWidth={2.4} /></span>
          <div><b className="block text-3xl font-extrabold tracking-tighter text-gradient">YourStore Admin</b><span className="text-sm text-gray-500">Owners, managers and cashiers</span></div>
        </div>
        <LoginForm next={next ?? "/"} />
      </div>
    </div>
  );
}
