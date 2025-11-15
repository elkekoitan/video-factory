import { Link, useNavigate } from 'react-router-dom';
import { Home, Compass, User, LogOut, DollarSign, Sparkles, Link2, BarChart3, Briefcase, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg"></div>
            <span className="text-xl font-bold text-gray-900">InfluenceHub</span>
          </Link>

          <div className="flex items-center space-x-6">
            <Link to="/" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
              <Home size={20} />
              <span className="hidden md:inline">Home</span>
            </Link>

            <Link to="/explore" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
              <Compass size={20} />
              <span className="hidden md:inline">Explore</span>
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <DollarSign size={20} />
                  <span className="hidden md:inline">Dashboard</span>
                </Link>

                <Link to="/content-studio" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <Sparkles size={20} />
                  <span className="hidden md:inline">AI Studio</span>
                </Link>

                <Link to="/social-connections" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <Link2 size={20} />
                  <span className="hidden md:inline">Connections</span>
                </Link>

                <Link to="/analytics" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <BarChart3 size={20} />
                  <span className="hidden md:inline">Analytics</span>
                </Link>

                <Link to="/sponsorships" className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <Briefcase size={20} />
                  <span className="hidden md:inline">Deals</span>
                </Link>

                {user?.isAdmin && (
                  <Link to="/admin" className="flex items-center space-x-2 text-red-600 hover:text-red-700 transition-colors">
                    <Shield size={20} />
                    <span className="hidden md:inline">Admin</span>
                  </Link>
                )}

                <Link
                  to={`/profile/${user?.username}`}
                  className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors"
                >
                  <User size={20} />
                  <span className="hidden md:inline">{user?.displayName}</span>
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-gray-700 hover:text-red-600 transition-colors"
                >
                  <LogOut size={20} />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
