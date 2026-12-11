import { signOut } from "@/auth";
import { SignOutSubmit } from "./sign-out-submit";

export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/signin" });
      }}
    >
      <SignOutSubmit />
    </form>
  );
}
