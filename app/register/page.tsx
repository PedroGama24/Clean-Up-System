import { AuthShell } from "@/components/shell/auth-shell";

import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Pedir acesso"
      subtitle="Crie sua conta. O administrador libera o acesso antes do primeiro uso."
    >
      <RegisterForm />
    </AuthShell>
  );
}
