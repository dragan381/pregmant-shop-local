import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import { adminTarget } from "../../lib/security/adminTarget";
import { isSecondFactorSatisfied, needsSecondFactor, type SecondFactorUser } from "../auth/secondFactor";
import { SecondFactorForm } from "./SecondFactorForm";

/**
 * "Potvrda prijave" (NFR-055, Phase 7.4 D3/D4). It replaces Payload's "unauthorized" view, where
 * Payload sends every logged-in session without admin access; in this project that is exactly a
 * session that still owes its second-factor code. It is a public admin route, so it decides here:
 * no session → login; access already granted → back to where the user was going.
 */
export function SecondFactorView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { permissions, req } = initPageResult;
  const { config } = req.payload;
  const adminRoute = config.routes.admin;
  const user = req.user as (SecondFactorUser & { email?: string }) | null;

  if (!user) redirect(formatAdminURL({ adminRoute, path: config.admin.routes.login }));
  const target = adminTarget(searchParams?.redirect, adminRoute);
  if (permissions.canAccessAdmin) redirect(target);

  const logoutHref = formatAdminURL({ adminRoute, path: config.admin.routes.logout });
  const owesCode = needsSecondFactor(user) && !isSecondFactorSatisfied(req);

  return (
    <div className="pregmat-2fa">
      <h1>Potvrda prijave</h1>
      {owesCode && user.totpEnabled === true ? (
        <SecondFactorForm
          action={`${config.routes.api}/users/totp/verify`}
          target={target}
          logoutHref={logoutHref}
        />
      ) : (
        <>
          <p>
            {owesCode
              ? "Za administratorski nalog mora biti podešen drugi faktor (kod iz aplikacije za autentifikaciju), a za ovaj nalog još nije. Developer ga podešava komandom „npm run seed -- totp <email>”."
              : "Ovaj nalog nema pristup administraciji."}
          </p>
          <a className="pregmat-logout" href={logoutHref}>
            Odjava
          </a>
        </>
      )}
    </div>
  );
}
