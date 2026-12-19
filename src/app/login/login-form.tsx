"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldShell, Input } from "@/components/ui/controls";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message ?? "Daxil olmaq alınmadı.");
        return;
      }
      const next = params.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch {
      setError("Şəbəkə xətası. Bağlantını yoxlayın.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm animate-fade-up">
      <h2 className="text-[28px] font-bold tracking-tight text-ink-950">Xoş gəldiniz 👋</h2>
      <p className="mt-2 text-sm text-ink-500">ToFun komandasının hesabı ilə daxil olun.</p>

      <div className="mt-8 flex flex-col gap-4">
        <FieldShell label="İstifadəçi adı" htmlFor="username">
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <Input id="username" autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} className="h-12 pl-10" required />
          </div>
        </FieldShell>
        <FieldShell label="Şifrə" htmlFor="password">
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 pr-11 pl-10"
              required
            />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-ink-400 hover:text-ink-700" aria-label="Şifrəni göstər">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </FieldShell>

        {error ? <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100">{error}</div> : null}

        <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
          Daxil ol
        </Button>
      </div>
      <p className="mt-8 text-center text-xs text-ink-400">Giriş yalnız ToFun əməkdaşları üçündür.</p>
    </form>
  );
}
