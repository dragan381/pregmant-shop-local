# Image Assets

The original site stores all product/category/hero images in [`public/images/`](../../public/images/). To reuse them in WordPress you need to upload them to the **Media Library** so they're available to both categories and products.

## Files to upload

Copy these 5 files from the Next.js project's `public/images/` folder into the WordPress Media Library:

| Source file | Used for |
|---|---|
| `hero-construction.jpg` | Homepage hero background |
| `category-cement.jpg` | "Cement" category thumbnail + all 4 cement product images |
| `category-paint.jpg` | "Boje i fasade" category thumbnail + all 4 paint product images |
| `category-insulation.jpg` | "Izolacija" category thumbnail + all 4 insulation product images |
| `category-tools.jpg` | "Alat" category thumbnail + all 4 tools product images |

## How to upload

1. In WP Admin, go to **Media → Add New**.
2. Drag and drop all 5 `.jpg` files at once from the `public/images/` folder.
3. Wait for the green check mark next to each file.

## Why filenames matter

The `products-import.csv` references images by **filename only** (e.g., `category-cement.jpg`, not a full path). WooCommerce's importer will look up each filename in the Media Library and attach it as the product's featured image automatically. **If you rename a file during upload, the import will fail to attach the image.**

## Replacing with real product photos later

When you have real product photography:

1. Upload each new image to **Media → Add New**.
2. Edit the product (**Products → All Products → [product name]**).
3. Click **Set product image** in the right sidebar → pick the new image.
4. Optionally add additional images via **Add product gallery images** (the original Next.js site only had one image per product, so this is purely an upgrade).

For the hero, edit the Home page → click the hero block → replace the background image in the block sidebar.
