import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getActiveSales } from '../services/api';
import { useAllCategories, useAllBrands } from '../hooks/useAllProductsQueries';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-hot-toast';
import { ShoppingCart, Check, Loader2 } from 'lucide-react';
import ProductCard from '../components/ui/ProductCard';

const SalesPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [filters, setFilters] = useState({
    category: '',
    brand: '',
    sortBy: 'saleEndDate',
    sortOrder: 'asc',
    page: 1,
    limit: 12
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [cartLoadingStates, setCartLoadingStates] = useState({});

  const { data: categories } = useAllCategories();
  const { data: brands } = useAllBrands();
  const { addToCart, isInCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Fetch sales products
  useEffect(() => {
    fetchSalesProducts();
  }, [filters]);

  const fetchSalesProducts = async () => {
    try {
      setLoading(true);
      const response = await getActiveSales(filters);
      const allProducts = response.data.products || [];
      
      // Filter out expired sales on client side as additional safety
      const now = new Date();
      const validProducts = allProducts.filter(product => {
        if (!product.isSaleActive || !product.saleEndDate) return false;
        const endDate = new Date(product.saleEndDate);
        return endDate > now; // Only include sales that haven't ended yet
      });
      
      setProducts(validProducts);
      setPagination(response.data.pagination || {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        hasNextPage: false,
        hasPrevPage: false
      });
    } catch (error) {
      console.error('Error fetching sales products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value,
      page: 1 // Reset to page 1 when filters change
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
    window.scrollTo(0, 0);
  };

  const formatCurrency = (amount) => `Rs. ${amount?.toLocaleString() || 0}`;

  const getSaleStatus = (product) => {
    const now = new Date();
    const startDate = new Date(product.saleStartDate);
    const endDate = new Date(product.saleEndDate);
    
    if (!product.isSaleActive) {
      return { status: 'disabled', text: 'Disabled', color: 'gray' };
    }
    
    if (now < startDate) {
      const diff = startDate - now;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      
      if (days > 0) return { status: 'upcoming', text: `Starts in ${days}d ${hours}h`, color: 'blue' };
      return { status: 'upcoming', text: 'Starting Soon', color: 'blue' };
    }
    
    // Don't show expired sales - they should be filtered out by backend
    if (now > endDate) {
      return null; // Return null for expired sales
    }
    
    const diff = endDate - now;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return { status: 'active', text: `${days}d ${hours}h left`, color: 'green' };
    if (hours > 0) return { status: 'active', text: `${hours}h ${minutes}m left`, color: 'green' };
    return { status: 'active', text: `${minutes}m left`, color: 'green' };
  };

  const getSalePrice = (regularPrice, discountPercentage) => {
    if (!discountPercentage || !regularPrice) return regularPrice;
    return Math.round(regularPrice * (1 - discountPercentage / 100));
  };

  const handleAddToCart = async (product, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const productId = product._id;
    
    // Check if user is authenticated
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: window.location.pathname } } });
      return;
    }
    
    // Check if already loading for this product
    if (cartLoadingStates[productId]) return;
    
    setCartLoadingStates(prev => ({ ...prev, [productId]: true }));
    
    try {
      await addToCart(productId, 1);
      toast.success('Product added to cart!');
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Failed to add item to cart');
    } finally {
      setCartLoadingStates(prev => ({ ...prev, [productId]: false }));
    }
  };

  const renderFilters = () => (
    <form className="space-y-6">
      {/* Category Filter */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Category
        </label>
        <select
          value={filters.category}
          onChange={(e) => handleFilterChange('category', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="">All Categories</option>
          {categories?.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {/* Brand Filter */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Brand
        </label>
        <select
          value={filters.brand}
          onChange={(e) => handleFilterChange('brand', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="">All Brands</option>
          {brands?.map((brand) => (
            <option key={brand._id} value={brand._id}>
              {brand.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sort Options */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Sort By
        </label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="saleEndDate">Ending Soon</option>
                  <option value="saleStartDate">Starting Soon</option>
                  <option value="discountPercentage">Highest Discount</option>
                  <option value="newest">Newest</option>
                </select>
      </div>

      {/* Sort Order */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Order
        </label>
        <select
          value={filters.sortOrder}
          onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </div>
    </form>
  );



  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-sm md:text-base text-gray-700">Loading sales...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-primary-50 via-white to-secondary-50 overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-primary-500 to-secondary-500 transform rotate-12 scale-150"></div>
        </div>
        
       
        <div className="relative container mx-auto px-4 py-16 md:py-24">
          <div className="text-center max-w-4xl mx-auto">
            {/* Main Heading */}
            <h1 className="text-3xl md:text-4xl lg:text-6xl font-bold text-gray-900 mb-6 font-heading leading-tight">
              Exclusive <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-secondary-600">Sales</span>
              <br />
              <span className="text-2xl md:text-3xl lg:text-4xl text-gray-600 font-normal">Save Big on Medical Supplies</span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-base md:text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
              Discover incredible discounts on premium medical equipment and supplies. 
              Quality healthcare products at unbeatable prices.
            </p>
            
            {/* CTA Button */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-primary-500 hover:bg-primary-600 text-white py-4 px-8 rounded-lg text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                Shop Now
              </button>
              <button
                onClick={() => setIsFilterOpen(true)}
                className="bg-white hover:bg-gray-50 text-gray-700 py-4 px-8 rounded-lg text-base font-medium transition-all duration-300 border border-gray-300 hover:border-primary-300 shadow-md hover:shadow-lg lg:hidden"
              >
                Filter Products
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Mobile Filter Button */}
        <div className="lg:hidden mb-4">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="w-full bg-primary-500 hover:bg-primary-600 text-white py-3 px-4 rounded-md text-sm font-medium transition duration-300 flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filters
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Mobile Filter Dialog */}
          {isFilterOpen && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="fixed inset-0 bg-black bg-opacity-25" onClick={() => setIsFilterOpen(false)}></div>
              <div className="fixed inset-y-0 right-0 z-50 flex max-w-xs w-full bg-white shadow-lg">
                <div className="w-full h-full flex flex-col overflow-y-auto bg-white py-4 pb-12 scrollbar-admin">
                  <div className="flex items-center justify-between px-4">
                    <h2 className="text-lg font-heading font-medium text-gray-800">Filters</h2>
                    <button
                      type="button"
                      className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md bg-white p-2 text-gray-500 hover:bg-gray-50 transition-colors duration-300"
                      onClick={() => setIsFilterOpen(false)}
                    >
                      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-4 px-4">
                    {renderFilters()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Desktop Filters Sidebar */}
          <div className="hidden lg:block lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 font-heading">Filters</h3>
              {renderFilters()}
            </div>
          </div>

          {/* Products Grid */}
          <div id="products-section" className="flex-1">
            {products.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2 font-heading">No sales found</h3>
                <p className="text-sm md:text-base text-gray-500">There are currently no active sales. Check back later!</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:gap-6">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <nav className="flex items-center space-x-2">
                      <button
                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                        disabled={!pagination.hasPrevPage}
                        className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition duration-300"
                      >
                        Previous
                      </button>
                      
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-2 text-sm font-medium rounded-md transition duration-300 ${
                            page === pagination.currentPage
                              ? 'bg-primary-500 text-white hover:bg-primary-600'
                              : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                      
                      <button
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={!pagination.hasNextPage}
                        className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition duration-300"
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesPage;
