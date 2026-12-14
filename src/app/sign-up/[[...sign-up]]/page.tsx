import { SignUp } from "@clerk/nextjs";
import LoginFrame, { loginAppearance } from "../../login/LoginFrame";

export default function SignUpPage() {
  return (
    <LoginFrame>
      <SignUp appearance={loginAppearance} />
    </LoginFrame>
  );
}
