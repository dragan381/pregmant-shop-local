import config from "@payload-config";
import "@payloadcms/next/css";
import "./custom.css";
import type { ServerFunctionClient } from "payload";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { notFound } from "next/navigation";
import React from "react";
import { assertCurrentRequestHasPrelaunchAccess, currentRequestHasPrelaunchAccess } from "@/lib/security/prelaunchGuards";

import { importMap } from "./admin/importMap.js";

type Args = { children: React.ReactNode };

const serverFunction: ServerFunctionClient = async function (args) {
  "use server";
  await assertCurrentRequestHasPrelaunchAccess();
  return handleServerFunctions({ ...args, config, importMap });
};

// Template layout, plus the direct pre-launch check behind proxy.ts (ADR-008.4, Phase 7b).
const Layout = async ({ children }: Args) => {
  if (!(await currentRequestHasPrelaunchAccess())) notFound();
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      {children}
    </RootLayout>
  );
};

export default Layout;
