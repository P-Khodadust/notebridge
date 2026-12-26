import { requireUser } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <header>
        <span>{user.email}</span>
        <SignOutButton />
      </header>
      <main>{children}</main>
    </>
  );
}
