"use client";

import { LogOutIcon, useConfig, useTranslation } from "@payloadcms/ui";
import { formatAdminURL } from "payload/shared";

type LogoutButtonProps = {
  /** `header`: top right of every admin page; `nav`: replaces Payload's unlabelled icon in the side menu. */
  placement?: "header" | "nav";
};

/**
 * A visible "Odjava" text button (FR-073; developer feedback 2026-12-20: Payload's logout is an
 * unlabelled icon at the bottom of the side menu that the owner did not find). A plain link, not a
 * Next `Link`: a prefetch of the logout route must never happen.
 */
export function LogoutButton({ placement = "header" }: LogoutButtonProps) {
  const {
    config: {
      admin: {
        routes: { logout },
      },
      routes: { admin },
    },
  } = useConfig();
  // "Odjava" in rs-latin; a second admin language later needs no code change.
  const { t } = useTranslation();

  return (
    <a
      href={formatAdminURL({ adminRoute: admin, path: logout })}
      className={`pregmat-logout pregmat-logout--${placement}`}
      data-testid={`logout-${placement}`}
    >
      <LogOutIcon />
      <span>{t("authentication:logOut")}</span>
    </a>
  );
}
