export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="wrap-page grid min-h-[70svh] place-items-center py-16">
      <div className="panel w-full max-w-lg space-y-7 sm:p-10">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
