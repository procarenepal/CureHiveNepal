import React from "react";
import { Link } from "react-router-dom";

const BentoFeaturedCategories = ({ categories, isLoading, title = "Featured Categories" }) => {
  if (isLoading) {
    return (
      <section className="bg-white pt-6 md:pt-8 pb-2 md:pb-4">
        <div className="w-full md:container mx-auto px-2 sm:px-4">
          <div className="mb-4 md:mb-6">
            <h2 className="text-xl md:text-2xl font-semibold text-[#111827]">
              {title}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:auto-rows-[240px] lg:auto-rows-[280px]">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`animate-pulse bg-gray-200 rounded-2xl h-64 md:h-full ${i === 0 ? 'md:col-span-2 md:row-span-1' : 'md:col-span-1 md:row-span-1'}`}></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!categories || categories.length === 0) return null;

  // We only take the first 5 for the bento layout
  const displayCategories = categories.slice(0, 5);

  const getGridClass = (index) => {
    switch (index) {
      case 0:
        return "md:col-span-2 md:row-span-1"; // Top full width
      case 1:
      case 2:
      case 3:
      case 4:
        return "md:col-span-1 md:row-span-1"; // Half width
      default:
        return "md:col-span-1 md:row-span-1";
    }
  };

  return (
    <section className="bg-white pt-6 md:pt-8 pb-2 md:pb-4">
      <div className="w-full md:container mx-auto px-2 sm:px-4">
        {/* Header */}
        <div className="mb-4 md:mb-6">
          <h2 className="text-xl md:text-2xl font-semibold text-[#111827]">
            {title}
          </h2>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:auto-rows-[240px] lg:auto-rows-[280px]">
          {displayCategories.map((category, index) => (
            <Link
              key={category._id || category.id}
              to={`/category/${category.slug}`}
              className={`group block w-full h-64 md:h-full rounded-2xl overflow-hidden relative shadow-sm hover:shadow-md transition-shadow duration-300 ${getGridClass(index)}`}
            >
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 transform-gpu will-change-transform"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                  <span className="text-2xl font-bold text-gray-400">
                    {category.name}
                  </span>
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BentoFeaturedCategories;
