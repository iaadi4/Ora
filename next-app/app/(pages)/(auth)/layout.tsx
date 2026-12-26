import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Logo } from "@/components/logo";
import { auth } from "@/lib/auth";

/** Sign-in and sign-up. Anyone already signed in goes straight to the app. */
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user) redirect("/home");

  return (
    <div className="flex min-h-dvh flex-col px-5">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-24 pt-6">
        <div className="rounded-sheet bg-sheet p-6 shadow-sheet sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
