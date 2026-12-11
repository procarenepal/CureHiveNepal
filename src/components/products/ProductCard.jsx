import React from 'react';
import UIProductCard from '../ui/ProductCard';

const ProductCard = ({ product, className }) => {
  return <UIProductCard product={product} className={className} />;
};

export default ProductCard;

