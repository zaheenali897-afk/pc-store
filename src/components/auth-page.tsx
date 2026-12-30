export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="wrap-page grid min-h-[70svh] place-items-center py-16">
      <div className="w-full max-w-md space-y-7">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
