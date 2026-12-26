import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-[420px] w-full flex flex-col gap-4">
        <span className="font-mono text-xs text-[#5e5e5e] dark:text-[#9e9ea6] tracking-widest">
          404
        </span>
        <h1 className="font-serif text-3xl text-[#1a1c1c] dark:text-[#f0f0f2] tracking-tight lowercase">
          page not found.
        </h1>
        <p className="text-sm text-[#5e5e5e] dark:text-[#9e9ea6] leading-relaxed">
          nothing here—just the koi drifting by.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="font-mono text-xs text-[#1a1c1c] dark:text-[#f0f0f2] hover:underline underline-offset-4"
          >
            ← back home
          </Link>
        </div>
      </div>
    </main>
  );
}
