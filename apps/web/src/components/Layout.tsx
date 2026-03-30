import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-semibold text-indigo-600 text-lg">
              Finance Tracker
            </Link>
            <Link to="/" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link to="/transactions" className="text-sm text-gray-600 hover:text-gray-900">Transactions</Link>
            <Link to="/budgets" className="text-sm text-gray-600 hover:text-gray-900">Budgets</Link>
            <Link to="/goals" className="text-sm text-gray-600 hover:text-gray-900">Goals</Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded px-3 py-1"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
