// src/components/CartItem.jsx
import React, { useState } from "react";
import "./CartItem.css"

export default function CartItem({ item, onUpdate, onRemove }) {
  const [qty, setQty] = useState(item.quantity || 1);

  function handleUpdate() {
    const parsed = Math.max(0, Number(qty || 0));
    if (onUpdate) onUpdate(item.id, parsed);
  }

  function handleRemove() {
    if (onRemove) onRemove(item.id);
  }

  return (
    <div className="cart-item">
      <div className="cart-left">
        <div className="cart-name">{item.product?.name}</div>
        <div className="cart-price">₹{item.product?.price}</div>
      </div>

      <div className="cart-controls">
        <input
          className="qty-input"
          type="number"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <button className="btn-update" onClick={handleUpdate}>Update</button>
        <button className="remove-btn" onClick={handleRemove}>Remove</button>
      </div>
    </div>
  );
}
