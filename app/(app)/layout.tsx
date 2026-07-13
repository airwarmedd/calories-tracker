import Nav from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Nav />
      <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-5 md:pb-12 md:pl-60 md:pr-8 md:pt-8">
        {children}
      </main>
    </div>
  );
}
