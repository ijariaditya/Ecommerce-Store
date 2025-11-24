import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import { Navigate } from "react-router-dom";
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import ProductPage from "./pages/ProductPage";
import SignupPage from "./pages/SignupPage";
import Header from "./components/Header";


function App() {
  return (
    <Router>
      
      <Header/>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/signup" element={<SignupPage />} />

        <Route path="/cart" element={<CartPage />} />

        <Route path="/orders" element={<OrdersPage />} />

        <Route path="/products" element={<ProductPage />} />

        <Route path="/product/:id" element={<ProductPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>

    </Router>
  );
}

export default App;
