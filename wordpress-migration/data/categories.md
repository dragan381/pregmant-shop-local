# Product Categories

Create these 4 categories manually in WooCommerce **before** importing the CSV. Path: `WP Admin → Products → Categories`.

The CSV uses the **Name** column to assign each product to its category, so the names must match exactly (including the spaces and Serbian diacritics in "Boje i fasade").

| # | Name | Slug | Image (from `public/images/`) |
|---|---|---|---|
| 1 | `Cement` | `cement` | `category-cement.jpg` |
| 2 | `Boje i fasade` | `boje` | `category-paint.jpg` |
| 3 | `Izolacija` | `izolacija` | `category-insulation.jpg` |
| 4 | `Alat` | `alat` | `category-tools.jpg` |

## Steps for each category

1. Click **Add New Category**.
2. Enter the **Name** exactly as shown above.
3. Set the **Slug** exactly as shown (lowercase, no diacritics — important for clean URLs).
4. Leave **Parent category** = `None` (these are all top-level).
5. Leave **Description** empty for now (RankMath will let you add SEO descriptions later).
6. Under **Thumbnail**, click **Upload/Add image** and select the corresponding image from the Media Library (you'll have uploaded these in the previous step — see `../assets/README.md`).
7. Click **Add New Category**.

## Verification

After creating all 4, the categories list page should show all 4 with their thumbnails. The product count column will be `0` until you run the CSV import in the next step.

After the import completes, those counts should be `4, 4, 4, 4`.
