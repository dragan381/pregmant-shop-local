"use client";

import { useState } from "react";
import { Plus, Minus, ShoppingCart, Package } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { formatPrice, formatQuantity } from "@/lib/catalog/format";
import { isOnPromotion } from "@/lib/catalog/promotion";
import type { CatalogProduct } from "@/lib/catalog/types";
import { invalidQuantity, outOfStock, tooManyCartLines } from "@/lib/messages/sr";

interface ProductCardProps {
  product: CatalogProduct;
}

// Old Lovable card, kept working on the new data until Phase 3 replaces it with ProductItem.
const ProductCard = ({ product }: ProductCardProps) => {
  const [quantity, setQuantity] = useState(1);
  const [showDetails, setShowDetails] = useState(false);
  const { addItem } = useCart();
  const image = product.images[0];

  const handleAddToCart = () => {
    const result = addItem(product, quantity);
    if (result !== "ok") {
      toast.error(result === "tooManyLines" ? tooManyCartLines : invalidQuantity);
      return;
    }
    toast("Dodato u zahtev", {
      description: `${product.name} (${formatQuantity(quantity, product.unit)})`,
    });
    setQuantity(1);
  };

  return (
    <div className="product-card flex flex-col h-full">
      <div className="relative aspect-square overflow-hidden">
        {image ? (
          <img
            src={image.url}
            alt={image.alt || product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          // Neutral placeholder for products without a photo (FR-014); Phase 2 adds the category icon.
          <div className="w-full h-full bg-muted flex items-center justify-center" role="img" aria-label={product.name}>
            <Package className="w-12 h-12 text-muted-foreground" aria-hidden="true" />
          </div>
        )}
        {isOnPromotion(product) && (
          <span className="absolute top-2 right-2 bg-accent text-accent-foreground text-xs px-2 py-1 rounded font-medium">
            Akcija
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <h3 className="font-bold text-foreground mb-1 line-clamp-2">
          {product.name}
        </h3>
        <p className="text-lg font-bold text-accent mb-2">
          {formatPrice(product.price)} / {product.unit}
        </p>

        {showDetails && (
          <p className="text-sm text-muted-foreground mb-3 animate-fade-in">
            {product.description}
          </p>
        )}

        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-sm text-accent hover:underline mb-3 text-left"
        >
          {showDetails ? "Sakrij detalje" : "Pogledaj više"}
        </button>

        <div className="mt-auto space-y-3">
          {product.outOfStock ? (
            // BR-003: a flagged product cannot be added; Phase 3 adds "Pozovite za dostupnost".
            <p className="w-full text-center py-2 px-4 rounded-md bg-muted text-muted-foreground font-medium">
              {outOfStock}
            </p>
          ) : (
            <>
              <div className="flex items-center justify-center gap-3 bg-muted rounded-md p-1">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2 hover:bg-secondary rounded transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-medium">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-2 hover:bg-secondary rounded transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2 px-4 rounded-md hover:bg-primary/90 transition-colors font-medium"
              >
                <ShoppingCart className="w-4 h-4" />
                Dodaj u zahtev
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
