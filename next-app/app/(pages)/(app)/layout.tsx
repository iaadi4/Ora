import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { auth } from "@/lib/auth";

/** Everything under here needs a signed-in user. */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <AppHeader name={session.user.name} email={session.user.email} />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:pt-14">
        {children}
      </main>
    </div>
  );
}
