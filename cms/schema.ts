import type { CollectionConfig, GlobalConfig } from "payload";
import { Categories } from "./collections/Categories";
import { LoginAttempts } from "./collections/LoginAttempts";
import { Media } from "./collections/Media";
import { Pages } from "./collections/Pages";
import { Products } from "./collections/Products";
import { SystemFlags } from "./collections/SystemFlags";
import { Users } from "./collections/Users";
import { Notifications } from "./globals/Notifications";
import { PromoBanner } from "./globals/PromoBanner";
import { SiteSettings } from "./globals/SiteSettings";

/**
 * Every collection and global of the project, in admin order. `payload.config.ts` registers exactly
 * these, and `cms/accessCoverage.test.ts` checks that each names all of its access rules.
 */
export const collections: CollectionConfig[] = [Products, Categories, Media, Pages, Users, LoginAttempts, SystemFlags];
export const globals: GlobalConfig[] = [SiteSettings, PromoBanner, Notifications];
