import { redirect } from "next/navigation";

export default function LegacyDiffRedirect() {
  redirect("/scope-lock");
}
