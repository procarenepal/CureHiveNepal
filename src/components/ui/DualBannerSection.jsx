import React from "react";
import { Link } from "react-router-dom";

const DualBannerSection = ({ banner1, banner2 }) => {
  if (!banner1?.image && !banner2?.image) return null;

  return (
    <section className="bg-white pt-2 md:pt-4 pb-4 md:pb-6">
      <div className="w-full md:container mx-auto px-2 sm:px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Banner 1 */}
          {banner1?.image ? (
            <Link 
              to={banner1?.link || "#"} 
              className="block w-full overflow-hidden rounded-xl shadow-sm hover:shadow-md transition-shadow"
            >
              <img 
                src={banner1.image} 
                alt="Promotional Banner 1" 
                className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-300 transform-gpu will-change-transform"
                loading="lazy"
              />
            </Link>
          ) : (
            <div className="hidden md:block"></div>
          )}

          {/* Banner 2 */}
          {banner2?.image ? (
            <Link 
              to={banner2?.link || "#"} 
              className="block w-full overflow-hidden rounded-xl shadow-sm hover:shadow-md transition-shadow"
            >
              <img 
                src={banner2.image} 
                alt="Promotional Banner 2" 
                className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-300 transform-gpu will-change-transform"
                loading="lazy"
              />
            </Link>
          ) : (
            <div className="hidden md:block"></div>
          )}
        </div>
      </div>
    </section>
  );
};

export default DualBannerSection;
