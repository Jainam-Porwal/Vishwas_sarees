import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom'
import NewOrder from './pages/NewOrder'
import OrderHistory from './pages/OrderHistory'
import Login from './pages/Login'
import AdminDashboard from './pages/AdminDashboard'
import { AuthProvider, useAuth } from './context/AuthContext'
import './App.css'

function ProtectedRoute({ children, adminOnly = false }) {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) return <div className="loading">Loading...</div>

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    if (adminOnly && user.role !== 'admin') {
        return <Navigate to="/" replace />
    }

    return children
}

function Navigation() {
    const { user, logout } = useAuth()

    if (!user) return null

    return (
        <header className="header">
            <div className="header-content">
                <h1 className="logo">✨ Vishwas Sarees</h1>
                <nav className="nav">
                    <Link to="/" className="nav-link">New Order</Link>
                    <Link to="/history" className="nav-link">Order History</Link>
                    {user.role === 'admin' && (
                        <Link to="/admin" className="nav-link" style={{ color: '#fbbf24' }}>Admin</Link>
                    )}
                    <button
                        onClick={logout}
                        className="nav-link"
                        style={{ background: 'none', border: 'none', color: 'var(--secondary)', padding: 0 }}
                    >
                        Logout
                    </button>
                    <span className="text-sm text-muted" style={{ marginLeft: '1rem' }}>
                        👤 {user.username}
                    </span>
                </nav>
            </div>
        </header>
    )
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <div className="app">
                    <Navigation />
                    <main className="main">
                        <Routes>
                            <Route path="/login" element={<Login />} />

                            <Route path="/" element={
                                <ProtectedRoute>
                                    <NewOrder />
                                </ProtectedRoute>
                            } />

                            <Route path="/history" element={
                                <ProtectedRoute>
                                    <OrderHistory />
                                </ProtectedRoute>
                            } />

                            <Route path="/admin" element={
                                <ProtectedRoute adminOnly={true}>
                                    <AdminDashboard />
                                </ProtectedRoute>
                            } />
                        </Routes>
                    </main>
                </div>
            </BrowserRouter>
        </AuthProvider>
    )
}

export default App
