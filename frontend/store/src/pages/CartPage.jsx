// src/pages/CartPage.jsx
import React, { useEffect, useState } from "react";
import api from "../api/apiClient";
import CartItem from "../components/CartItem";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./CartPage.css";

export default function CartPage() {
  useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load the cart
  async function load() {
    setLoading(true);
    try {
      const r = await api.get("/cart/");
      const got = Array.isArray(r.data) ? r.data : (r.data.items || []);
      setItems(got);

      // --- UPDATE HEADER COUNT ---
      const count = got.reduce((s, it) => s + it.quantity, 0);
      window.dispatchEvent(new CustomEvent("cart-updated", { detail: count }));

    } catch (e) {
      console.error("cart fetch error", e);
      if (e.response && e.response.status === 401) navigate("/login");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // Update quantity
  async function onUpdate(cart_item_id, qty) {
    try {
      const r = await api.post("/cart/update/", { cart_item_id, quantity: qty });
      const got = Array.isArray(r.data) ? r.data : (r.data.items || []);
      setItems(got);

      // update counter
      const count = got.reduce((s, it) => s + it.quantity, 0);
      window.dispatchEvent(new CustomEvent("cart-updated", { detail: count }));

    } catch (e) {
      console.error("update failed", e);
      alert("Update failed");
    }
  }

  // Remove item
  async function onRemove(cart_item_id) {
    try {
      const r = await api.post("/cart/update/", { cart_item_id, quantity: 0 });
      const got = Array.isArray(r.data) ? r.data : (r.data.items || []);
      setItems(got);

      const count = got.reduce((s, it) => s + it.quantity, 0);
      window.dispatchEvent(new CustomEvent("cart-updated", { detail: count }));

    } catch (e) {
      console.error("remove failed", e);
      alert("Remove failed");
    }
  }

  // Checkout
  async function onCheckout() {
    try {
      await api.post("/checkout/", {
        full_name: "Guest",
        email: "guest@example.com",
        address: "N/A"
      });

      alert("Order placed!");

      await load();
      navigate("/orders");

    } catch (e) {
      console.error("checkout failed", e);
      alert(e?.response?.data?.detail || "Checkout failed");
    }
  }

  const total = items.reduce(
    (s, it) => s + it.quantity * Number(it.product?.price || 0),
    0
  );

  return (
    <div className="page container">
      <h2>Your Cart</h2>

      {loading ? (
        <div className="info">Loading cart…</div>
      ) : items.length === 0 ? (
        <div className="info">Your cart is empty.</div>
      ) : (
        <>
          {/* CART LIST */}
          <ul className="cart-list">
            {items.map((it) => (
              <CartItem
                key={it.id}
                item={it}
                onUpdate={onUpdate}
                onRemove={onRemove}
              />
            ))}
          </ul>

          {/* CHECKOUT BOX */}
          <div className="checkout-box">
            <div className="checkout-row">
              <div>Total</div>
              <div className="price">₹{total.toFixed(2)}</div>
            </div>

            <div className="checkout-actions">
              <button className="btn-checkout" onClick={onCheckout}>
                Checkout
              </button>
              <button className="btn-secondary" onClick={() => navigate("/")}>
                Continue Shopping
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
