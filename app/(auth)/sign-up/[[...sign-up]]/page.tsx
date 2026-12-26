import { SignUp } from "@clerk/nextjs";
import { AuthShell } from "../../_components/AuthShell";

export default function Page() {
  return (
    <AuthShell title="Start practicing for free">
      <SignUp />
    </AuthShell>
  );
}
