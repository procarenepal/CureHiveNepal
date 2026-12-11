import React from "react";
import { Link } from "react-router-dom";
import ProductCard from "../ui/ProductCard";
import { TooltipProvider } from "../ui/tooltip";
import { ChevronsRight } from "lucide-react";

const HotSellingSection = ({ products, isLoading }) => {
  // Product Skeleton Loader Component
  const ProductSkeletonLoader = () => {
    return (
      <div className="bg-white rounded-mobile-lg shadow-mobile overflow-hidden">
        <div className="aspect-square w-full bg-gray-200 animate-pulse"></div>
        <div className="p-3 xs:p-4">
          <div className="h-4 bg-gray-200 animate-pulse rounded-full mb-2 w-3/4"></div>
          <div className="h-3 bg-gray-200 animate-pulse rounded-full mb-3 w-1/2"></div>
          <div className="h-5 bg-gray-200 animate-pulse rounded-full mb-3 w-1/3"></div>
          <div className="h-8 bg-gray-200 animate-pulse rounded-full w-full"></div>
        </div>
      </div>
    );
  };

  return (
    <section className="bg-white py-6 sm:py-8 md:py-10">
      <div className="w-full md:container mx-auto px-2 sm:px-4">
        {/* Custom Header matching the design */}
        <div className="flex items-center justify-between mb-6">
          <div className="relative inline-flex items-center">
            {/* The flame-like background SVG */}
            <svg 
              className="absolute left-0 top-1/2 -translate-y-1/2 h-[120%] w-[140%] z-0" 
              viewBox="0 0 200 60" 
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="flameGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ffedd5" stopOpacity="0.8" />
                  <stop offset="20%" stopColor="#fdba74" stopOpacity="1" />
                  <stop offset="70%" stopColor="#f97316" stopOpacity="1" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="1" />
                </linearGradient>
              </defs>
              <path 
                d="M 0 10 C 20 10, 80 5, 120 15 Q 160 25, 190 10 Q 170 30, 200 35 Q 160 40, 180 50 Q 140 45, 100 55 C 60 65, 20 50, 0 50 Z" 
                fill="url(#flameGrad)" 
              />
            </svg>
            <h2 className="text-xl md:text-2xl font-bold text-[#1E3A8A] pl-2 pr-6 py-1 tracking-tight relative z-10">
              Hot Selling
            </h2>
          </div>
          <Link 
            to="/products?sort=popular" 
            className="text-[#1E3A8A] hover:text-blue-700 transition-colors"
          >
            <ChevronsRight className="w-6 h-6 md:w-8 md:h-8" strokeWidth={2.5} />
          </Link>
        </div>

        {/* Products Grid */}
        <TooltipProvider>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 xs:gap-4 md:gap-6">
            {isLoading ? (
              // Show skeleton loaders when loading
              Array(4).fill(0).map((_, index) => (
                <div key={`skeleton-${index}`} className="w-full">
                  <ProductSkeletonLoader />
                </div>
              ))
            ) : products && products.length > 0 ? (
              // Show products when available, filter out any null/invalid products
              products.slice(0, 4).filter(product => product && (product._id || product.id)).map((product) => (
                <div key={product._id || product.id} className="w-full">
                  <ProductCard product={product} />
                </div>
              ))
            ) : (
              // Show message when no products
              <div className="col-span-2 sm:col-span-3 lg:col-span-4 py-10 text-center">
                <p className="text-admin-slate-500">No hot selling products available at this time.</p>
              </div>
            )}
          </div>
        </TooltipProvider>
      </div>
    </section>
  );
};

export default HotSellingSection;
