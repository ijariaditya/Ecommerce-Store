// src/pages/ProductPage.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/apiClient";
import { useAuth } from "../context/AuthContext";
import "./ProductPage.css";

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/products/${id}/`)
      .then((r) => { if (!cancelled) setProduct(r.data); })
      .catch((e) => { console.error("product load error", e); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  async function addToCart() {
    if (!user) return navigate("/login");
    try {
      await api.post("/cart/add/", { product_id: product.id, quantity: qty });
      alert("Added to cart");
      navigate("/cart");
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.detail || "Failed to add to cart");
    }
  }

  if (loading) return <div className="page container">Loading…</div>;
  if (!product) return <div className="page container">Product not found.</div>;

  return (
    <div className="page container">
      <div className="product-card-large">
        <h2>{product.name}</h2>
        <p className="muted">{product.description || "No description available."}</p>

        <div className="product-meta">
          <div className="price">₹{product.price}</div>
          <div className="inventory">In stock: {product.inventory ?? "—"}</div>
        </div>

        <div className="product-actions">
          <input
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))}
            className="small-input"
          />
          <button className="btn-add" onClick={addToCart}>Add to cart</button>
        </div>
      </div>
    </div>
  );
}
