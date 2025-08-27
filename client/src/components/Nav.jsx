import { Link, useNavigate } from "react-router-dom";

export default function Nav() {
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem("access");
  const logout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    navigate("/login");
  };
  return (
    <nav className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="font-semibold">IMS</div>
        {loggedIn && (
          <div className="flex gap-4">
            <Link to="/">Dashboard</Link>
            <Link to="/products">Products</Link>
            <Link to="/purchases">Purchases</Link>
            <Link to="/sales">Sales</Link>
            <button onClick={logout} className="text-red-600">Logout</button>
          </div>
        )}
      </div>
    </nav>
  );
}
