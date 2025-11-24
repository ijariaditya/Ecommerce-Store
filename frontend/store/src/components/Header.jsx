// src/components/Header.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Header.css";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [cartCount, setCartCount] = useState(0);

  // listen for cart updates
  useEffect(() => {
    function handleUpdate(e) {
      setCartCount(e.detail || 0);
    }
    window.addEventListener("cart-updated", handleUpdate);
    return () => window.removeEventListener("cart-updated", handleUpdate);
  }, []);

  return (
    <header className="header">
      <div className="header-left">
        <button className="home-btn" onClick={() => navigate("/")}>
          Home
        </button>
      </div>

      <div className="header-right">
        {/* CART */}
        <button className="cart-btn" onClick={() => navigate("/cart")}>
          Cart
          {cartCount > 0 && (
            <span className="cart-badge">{cartCount}</span>
          )}

         
        </button>


           <button className="orders-btn" onClick={()=> navigate("/orders")}>
            Orders
          </button>
        {/* AUTH */}
        {!user ? (
          <>
            <button className="btn-login" onClick={() => navigate("/login")}>Login</button>
            <button className="btn-signup" onClick={() => navigate("/signup")}>Signup</button>
          </>
        ) : (
          <button className="btn-logout" onClick={logout}>
            Logout ({user.username})
          </button>
        )}
      </div>
    </header>
  );
}
