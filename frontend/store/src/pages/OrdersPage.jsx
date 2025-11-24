// src/pages/OrdersPage.jsx
import React, { useEffect, useState } from "react";
import api from "../api/apiClient";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./OrdersPage.css";

export default function OrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    setLoading(true);
    api.get("/orders/")
      .then((r) => setOrders(r.data || []))
      .catch((e) => {
        console.error("orders fetch failed", e);
        setOrders([]);
      })
      .finally(() => setLoading(false));
  }, [user, navigate]);

  return (
    <div className="page container">
      <h2>Your Orders</h2>
      {loading ? <div className="info">Loading…</div> :
        orders.length === 0 ? <div className="card">No orders yet</div> :
        orders.map(o => (
          <div key={o.id} className="card order-card">
            <div><strong>Order #{o.id}</strong></div>
            <div>Total: ₹{o.total}</div>
            <div>Status: {o.status}</div>
          </div>
        ))
      }
    </div>
  );
}
