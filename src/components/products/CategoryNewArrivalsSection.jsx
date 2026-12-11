import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import ProductCard from '../ui/ProductCard';
import { TooltipProvider } from '../ui/tooltip';
import { Link } from 'react-router-dom';

const CategoryNewArrivalsSection = ({ categoryKeyword, title }) => {
  // Step 1: Get ALL categories (flat), search for the keyword
  const { data: category, isLoading: isCategoryLoading } = useQuery({
    queryKey: ['find-category-by-keyword', categoryKeyword],
    queryFn: async () => {
      const response = await api.get('/categories', {
        params: { format: 'flat' }
      });

      // The public API returns { statusCode, data, message, success }
      // data is either flat array or tree depending on format param
      const rawData = response.data?.data;
      if (!rawData) return null;

      // rawData should be a flat array when format=flat
      const allCats = Array.isArray(rawData) ? rawData : [];
      
      const found = allCats.find(c =>
        c.name?.toLowerCase().includes(categoryKeyword.toLowerCase())
      );
      return found || null;
    },
    staleTime: 10 * 60 * 1000,
  });

  // Step 2: Fetch products for that category
  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ['category-new-products', category?._id],
    enabled: !!category?._id,
    queryFn: async () => {
      const response = await api.get('/products', {
        params: {
          category: category._id,
          limit: 8,
          sortBy: 'newest'
        }
      });
      if (response.data?.success && response.data?.data?.products) {
        return response.data.data.products;
      }
      return [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = isCategoryLoading || isProductsLoading;

  // If still loading categories, show nothing (don't show empty sections)
  if (isCategoryLoading) return null;

  // If category not found, don't render
  if (!category) return null;

  // If products still loading OR no products, don't render
  if (!isLoading && (!products || products.length === 0)) return null;

  const cleanName = title || category.name.replace(/ categor(y|ies)/i, '').trim();

  return (
    <section className="bg-gray-50 py-6 sm:py-8 md:py-10 lg:py-12">
      <div className="md:container mx-auto px-4">
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl xs:text-2xl sm:text-3xl font-heading font-bold text-admin-slate-800 mb-2">
            New {cleanName} Supplies
          </h2>
          <p className="text-sm xs:text-base text-admin-slate-500">
            Latest additions to our {cleanName.toLowerCase()} inventory
          </p>
        </div>

        <TooltipProvider>
          <div className="flex overflow-x-auto lg:grid lg:grid-cols-6 gap-3 md:gap-6 snap-x snap-mandatory pb-4 -mx-2 px-2 lg:mx-0 lg:px-0 lg:overflow-visible scrollbar-hide">
            {isLoading
              ? [...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="w-[45%] sm:w-[30%] lg:w-auto flex-shrink-0 snap-start bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 animate-pulse"
                  >
                    <div className="aspect-square w-full bg-gray-200" />
                    <div className="p-3 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4" />
                      <div className="h-3 bg-gray-200 rounded w-1/2" />
                      <div className="h-8 bg-gray-200 rounded w-full" />
                    </div>
                  </div>
                ))
              : products.map(product => (
                  <div
                    key={product._id || product.id}
                    className="w-[45%] sm:w-[30%] lg:w-auto flex-shrink-0 snap-start"
                  >
                    <ProductCard product={product} />
                  </div>
                ))
            }
          </div>
        </TooltipProvider>

        <div className="mt-6 md:mt-8 text-center">
          <Link
            to={`/category/${category.slug}`}
            className="inline-flex items-center px-4 py-2 border border-primary-500 text-primary-600 font-medium rounded-mobile hover:bg-primary-50 transition-colors text-sm"
          >
            View all {cleanName} products
            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CategoryNewArrivalsSection;
