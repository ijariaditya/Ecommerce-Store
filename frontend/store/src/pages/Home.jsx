// src/pages/Home.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/apiClient";
import ProductCard from "../components/ProductCard";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [products, setProducts] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // -------- LOAD CART COUNT --------
  async function loadCartCount() {
    try {
      const res = await api.get("/cart/");
      const items = Array.isArray(res.data.items) ? res.data.items : [];
      const count = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
      console.log("loadCartCount: got", count, "items:", items);
      window.dispatchEvent(new CustomEvent("cart-updated", { detail: count }));
      return count;
    } catch (err) {
      console.warn("loadCartCount failed:", err?.response?.status, err?.response?.data || err.message);
      // If backend returns 401 (not authenticated) but the add call used session_key, the GET may not find cart.
      // Still dispatch a generic event so header can decide to re-fetch or show 0.
      window.dispatchEvent(new CustomEvent("cart-updated", { detail: 0 }));
      return 0;
    }
  }

  // -------- LOAD PRODUCTS --------
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .get("/products/")
      .then((res) => {
        if (cancelled) return;

        const list = res.data || [];
        setProducts(list);
        setFeatured(list.slice(0, 4));
        loadCartCount();
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
          setFeatured([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = query
    ? products.filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase())
      )
    : products;

  return (
    <div className="home-page container">
      <section className="hero card">
        <div className="hero-left">
          <h1>Welcome to MyStore</h1>

          <div className="hero-actions">
            <input
              className="search-input"
              placeholder="Search products…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <button className="btn-search">Search</button>
          </div>
        </div>

        <div className="hero-right">
          <div className="promo-box">
            <div className="promo-title">Spring Sale</div>
            <div className="promo-sub">Up to 25% off</div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="featured-section">
        <h2>Featured</h2>
        {loading ? (
          <div className="info">Loading…</div>
        ) : (
          <div className="grid featured-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} p={p} onAdd={loadCartCount} />
            ))}
          </div>
        )}
      </section>

      {/* All products */}
      <section className="all-products">
        <h2>All Products</h2>
        {loading ? (
          <div className="info">Loading products…</div>
        ) : (
          <div className="grid products-grid">
            {filtered.map((p) => (
              <ProductCard key={p.id} p={p} onAdd={loadCartCount} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
