import createBreadcrumb from './breadcrumb.js';
import { getCategoryUrl } from './routes.js';

export function formatCategoryLabel(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function createProductListBreadcrumb(category, categoryLabel) {
  return createBreadcrumb([
    { label: 'Home', href: '/' },
    ...(category
      ? [
        { label: 'Products', href: '/products' },
        { label: categoryLabel },
      ]
      : [{ label: 'Products' }]),
  ]);
}

export function createProductDetailBreadcrumb(product, category) {
  return createBreadcrumb([
    { label: 'Home', href: '/' },
    ...(category
      ? [{
        label: formatCategoryLabel(category),
        href: getCategoryUrl(category),
      }]
      : []),
    { label: product.title },
  ]);
}
