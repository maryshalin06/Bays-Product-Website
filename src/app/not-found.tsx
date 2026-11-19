import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
      <p className="font-display text-8xl font-black text-turmeric">404</p>
      <h1 className="font-display text-4xl font-black text-forest">Page not found</h1>
      <Link href="/" className="rounded-full bg-forest px-6 py-3 font-bold text-cream">Go to Bay&apos;s home</Link>
    </main>
  );
}
