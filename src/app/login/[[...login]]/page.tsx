import { SignIn } from "@clerk/nextjs";
import LoginFrame, { loginAppearance } from "../LoginFrame";

export default function LoginPage() {
  return (
    <LoginFrame>
      <SignIn path="/login" appearance={loginAppearance} />
    </LoginFrame>
  );
}
