"use client"

import { useState } from 'react';
import { 
  Shield, 
  Smartphone, 
  Wifi, 
  Users, 
  TrendingUp, 
  CheckCircle, 
  ArrowRight,
  Phone,
  Globe,
  Lock,
  Zap
} from 'lucide-react';

function Home() {
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();
      
      if (data.token) {
        localStorage.setItem('token', data.token);
        
        // Redirect based on role
        if (data.user.role === 'ADMIN') {
          window.location.href = '/admin/dashboard';
        } else {
          window.location.href = '/dashboard';
        }
      } else {
        alert(data.error || 'Login failed');
      }
    } catch (error) {
      alert('Login error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container-responsive py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Phone className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">TPP Reseller Platform</h1>
                <p className="text-sm text-gray-500">Airtime & Data Bundle Solutions</p>
              </div>
            </div>
            <div className="space-y-3">
  {/* Interactive Globe with Networks Count */}
  <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl transition-all duration-300 ease-in-out hover:shadow-xl hover:border-blue-400 cursor-pointer group">
    <div className="flex items-center space-x-3">
      <div className="p-2 bg-blue-50 rounded-full transition-all duration-500 group-hover:bg-blue-100 group-hover:rotate-180">
        <Globe className="h-6 w-6 text-blue-600" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-800">Ghana Mobile Networks</h3>
        <p className="text-sm text-gray-600">3 major providers available</p>
      </div>
    </div>
    <div className="text-right">
      <div className="text-2xl font-bold text-blue-600">3</div>
      <div className="text-xs text-gray-500">networks</div>
    </div>
  </div>
</div>
          </div>
        </div>
      </header>

      <div className="container-responsive py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Platform Info */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-sm font-medium">
                <Shield className="h-4 w-4 mr-2" />
                Production Ready Platform
              </div>
              <h1 className="text-4xl font-bold text-gray-900 leading-tight">
                Professional Airtime & Data Bundle 
                <span className="text-blue-600"> Reselling Platform</span>
              </h1>
              <p className="text-xl text-gray-600 leading-relaxed">
                Streamline your telecom business with our comprehensive platform. 
                Manage sub-vendors, process transactions, and grow your network with confidence.
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-2 gap-6">
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-2 rounded-lg">
                  <Smartphone className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Airtime Sales</h3>
                  <p className="text-sm text-gray-600">All Ghana networks supported</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="bg-purple-100 p-2 rounded-lg">
                  <Wifi className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Data Bundles</h3>
                  <p className="text-sm text-gray-600">MTN, Vodafone, AirtelTigo</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Sub-Vendor Management</h3>
                  <p className="text-sm text-gray-600">Create and manage resellers</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="bg-amber-100 p-2 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Real-time Analytics</h3>
                  <p className="text-sm text-gray-600">Track performance & revenue</p>
                </div>
              </div>
            </div>

            {/* Key Benefits */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">Platform Benefits</h3>
              <div className="space-y-2">
                {[
                  'Secure wallet management with instant transactions',
                  'Mobile money integration for easy top-ups',
                  'Automated transaction status monitoring',
                  'Comprehensive admin and vendor dashboards'
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span className="text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side - Login Form */}
          <div className="bg-white rounded-2xl shadow-xl p-8 border">
            <div className="text-center mb-8">
              <div className="bg-blue-600 p-3 rounded-full w-16 h-16 mx-auto mb-4">
                <Lock className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Platform Access</h2>
              <p className="text-gray-600 mt-2">Sign in to your vendor account</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-8 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">Demo Credentials</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Admin:</span>
                  <span className="font-mono">admin / admin123</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sub-Vendor:</span>
                  <span className="font-mono">subvendor / vendor123</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
              <Zap className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">99.9%</h3>
            <p className="text-gray-600">Uptime Guarantee</p>
          </div>
          
          <div className="text-center">
            <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">Instant</h3>
            <p className="text-gray-600">Transaction Processing</p>
          </div>
          
          <div className="text-center">
            <div className="bg-purple-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
              <Shield className="h-8 w-8 text-purple-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">Bank-Level</h3>
            <p className="text-gray-600">Security Standards</p>
          </div>
          
          <div className="text-center">
            <div className="bg-amber-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
              <Users className="h-8 w-8 text-amber-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">24/7</h3>
            <p className="text-gray-600">Support Available</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-20">
        <div className="container-responsive">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Phone className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-semibold">TPP Reseller Platform</span>
            </div>
            <p className="text-gray-400">
              Professional airtime and data bundle reselling platform for Ghana networks
            </p>
            <div className="mt-4 text-sm text-gray-500">
              © 2025 TPP Reseller Platform. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;