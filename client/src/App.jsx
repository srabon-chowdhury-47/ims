import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Nav from "./components/Nav";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Purchases from "./pages/Purchases";
import Sales from "./pages/Sales";

function Private({ children }) {
  const loggedIn = !!localStorage.getItem("access");
  return loggedIn ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <BrowserRouter>
        <Nav />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Private><Dashboard /></Private>} />
          <Route path="/products" element={<Private><Products /></Private>} />
          <Route path="/purchases" element={<Private><Purchases /></Private>} />
          <Route path="/sales" element={<Private><Sales /></Private>} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </>
  );
}
