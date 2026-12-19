import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <p className="text-6xl font-extrabold text-deep-800">404</p>
      <p className="text-ink-500">Belə səhifə yoxdur.</p>
      <Link href="/" className="rounded-full bg-mint-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-mint-600">İdarə panelinə qayıt</Link>
    </div>
  );
}
