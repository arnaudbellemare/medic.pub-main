export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main className='flex min-h-svh w-full flex-col overflow-y-auto px-4 py-4 md:px-6 md:py-6 lg:px-8'>
      {children}
    </main>
  );
}
