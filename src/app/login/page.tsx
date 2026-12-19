import { Suspense } from "react";
import { LogoMark } from "@/components/shell/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Daxil ol" };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-stretch p-0 lg:p-5">
      <div className="mx-auto grid w-full max-w-[1400px] overflow-hidden bg-white lg:grid-cols-[1.05fr_1fr] lg:rounded-[32px] lg:shadow-[0_30px_80px_-40px_rgb(8_65_76/0.45)]">
        <aside className="relative hidden overflow-hidden bg-deep-800 p-12 text-white lg:flex lg:flex-col">
          <div className="absolute inset-0 bg-[radial-gradient(700px_400px_at_100%_0%,rgb(129_98_246/0.45),transparent),radial-gradient(500px_300px_at_0%_100%,rgb(129_98_246/0.2),transparent)]" />
          <div className="relative flex items-center gap-2.5">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white p-1.5"><LogoMark className="size-9" /></span>
            <span className="text-2xl font-extrabold tracking-tight">ToFun<span className="text-mint-400">.</span></span>
          </div>
          <div className="relative mt-auto">
            <p className="text-sm font-semibold tracking-widest text-mint-400 uppercase">İdarə paneli</p>
            <h1 className="mt-3 max-w-md text-4xl leading-tight font-bold">Bütün platforma — bir ekranda.</h1>
            <p className="mt-4 max-w-md text-white/60">Bizneslər, rezervasiyalar, ödənişlər, moderasiya və platforma qaydaları. Hər şeyi tapmaq üçün ⌘K kifayətdir.</p>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
              {[
                ["Bizneslər", "store"],
                ["Rezervasiyalar", "calendar"],
                ["Maliyyə", "wallet"],
              ].map(([label]) => (
                <div key={label} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                  <div className="mb-6 h-1.5 w-8 rounded-full bg-mint-400" />
                  <p className="text-sm font-semibold text-white/90">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
        <section className="flex items-center justify-center px-6 py-16">
          <Suspense>
            <LoginForm />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
