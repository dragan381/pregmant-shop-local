"use client";

import { X, Trash2, Plus, Minus, ShoppingBag, Package } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useState } from "react";
import { toast } from "sonner";
import { formatPrice, formatQuantityNumber } from "@/lib/catalog/format";
import type { ProductId } from "@/lib/catalog/types";
import { estimatedTotal } from "@/lib/messages/sr";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

// Old Lovable drawer on the new cart state; Phase 5 rebuilds it (FR-034, FR-036) with the /zahtev form.
const CartDrawer = ({ isOpen, onClose }: CartDrawerProps) => {
  const { lines, removeItem, setQuantity, total, clear } = useCart();
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    note: "",
  });

  const decreaseQuantity = (productId: ProductId, quantity: number) => {
    if (quantity - 1 <= 0) {
      removeItem(productId);
      return;
    }
    setQuantity(productId, quantity - 1);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Porudžbina poslata!", {
      description: "Kontaktiraćemo vas u najkraćem roku.",
    });
    clear();
    setShowOrderForm(false);
    setFormData({ name: "", phone: "", email: "", address: "", note: "" });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div className="absolute inset-0 bg-foreground/50" onClick={onClose} />

      {/* Drawer */}
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-card shadow-xl animate-slide-in flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            Zahtev
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {lines.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Vaš zahtev je prazan</p>
            </div>
          ) : showOrderForm ? (
            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Ime i prezime *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Telefon *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Adresa dostave *
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Napomena
                </label>
                <textarea
                  value={formData.note}
                  onChange={(e) =>
                    setFormData({ ...formData, note: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background resize-none"
                  rows={3}
                />
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {lines.map((line) => (
                <div
                  key={line.productId}
                  className="flex gap-3 p-3 bg-muted rounded-lg"
                >
                  {line.product.imageUrl ? (
                    <img
                      src={line.product.imageUrl}
                      alt={line.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded bg-card flex items-center justify-center" aria-hidden="true">
                      <Package className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm line-clamp-1">
                      {line.product.name}
                    </h4>
                    <p className="text-accent-text font-bold text-sm">
                      {formatPrice(line.product.price)} / {line.product.unit}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() =>
                          decreaseQuantity(line.productId, line.quantity)
                        }
                        className="p-1 hover:bg-secondary rounded"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-sm min-w-6 text-center">
                        {formatQuantityNumber(line.quantity)}
                      </span>
                      <button
                        onClick={() =>
                          setQuantity(line.productId, line.quantity + 1)
                        }
                        className="p-1 hover:bg-secondary rounded"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => removeItem(line.productId)}
                    className="p-2 text-destructive hover:bg-destructive/10 rounded self-start"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {lines.length > 0 && (
          <div className="border-t border-border p-4 space-y-4">
            <div className="flex justify-between items-center text-lg font-bold">
              <span>{estimatedTotal}:</span>
              <span className="text-accent-text">
                {formatPrice(total)}
              </span>
            </div>
            {showOrderForm ? (
              <div className="flex gap-2">
                <button
                  onClick={() => setShowOrderForm(false)}
                  className="flex-1 py-3 border border-border rounded-md font-medium hover:bg-muted transition-colors"
                >
                  Nazad
                </button>
                <button
                  onClick={handleSubmitOrder}
                  className="flex-1 py-3 bg-accent text-accent-foreground rounded-md font-medium hover:bg-accent/90 transition-colors"
                >
                  Pošalji
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowOrderForm(true)}
                className="w-full py-3 bg-accent text-accent-foreground rounded-md font-medium hover:bg-accent/90 transition-colors"
              >
                Naruči
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;
