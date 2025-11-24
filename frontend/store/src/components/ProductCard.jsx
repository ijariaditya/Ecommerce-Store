// src/components/ProductCard.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/apiClient";
import "./ProductCard.css";

export default function ProductCard({ p, onAdd }) {
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  async function handleAdd() {
    setAdding(true);
    try {
      // POST (ensure trailing slash)
      await api.post("/cart/add/", { product_id: p.id, quantity: 1 });

      // preferred: notify parent to do exact count fetch
      if (typeof onAdd === "function") {
        try {
          await onAdd(); // Home.loadCartCount will fetch & dispatch exact count
          setAdding(false);
          return;
        } catch (err) {
          // if parent's handler fails, fall through to fallback
          console.warn("onAdd failed:", err);
        }
      }

      // fallback: fetch cart and dispatch event with computed count
      try {
        const r = await api.get("/cart/");
        const items = Array.isArray(r.data.items) ? r.data.items : [];
        const count = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
        window.dispatchEvent(new CustomEvent("cart-updated", { detail: count }));
      } catch (e) {
        // if fetch fails, still dispatch a generic event so header can decide to re-fetch
        window.dispatchEvent(new CustomEvent("cart-updated"));
      }
    } catch (err) {
      console.error("Add to cart failed:", err);
      alert(err?.response?.data?.detail || "Failed to add to cart");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="card product-card">
      <div className="product-body">
        <h3 className="product-title">{p.name}</h3>
        <p className="product-desc">{p.description || "No description"}</p>
      </div>

      <div className="product-footer">
        <strong className="product-price">₹{p.price}</strong>

        <div className="btn-row">
          <button className="btn add-btn" onClick={handleAdd} disabled={adding}>
            {adding ? "Adding…" : "Add to Cart"}
          </button>

          <button className="btn view-btn" onClick={() => navigate(`/product/${p.id}`)}>
            View
          </button>
        </div>
      </div>
    </article>
  );
}
