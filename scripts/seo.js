
/**
 * SmartShop SEO Optimization
 * Adobe Experience Manager Edge Delivery Services
 */

function getMeta(name) {
    return document.querySelector(`meta[name="${name}"]`)
        ?.getAttribute('content') || '';
}

function getProperty(property) {
    return document.querySelector(`meta[property="${property}"]`)
        ?.getAttribute('content') || '';
}

function addMeta(attribute, key, content) {
    if (!content) return;

    let element = document.head.querySelector(
        `meta[${attribute}="${key}"]`,
    );

    if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.append(element);
    }

    element.setAttribute('content', content);
}

function addCanonical(url) {
    if (!url) return;

    let canonical = document.querySelector(
        'link[rel="canonical"]',
    );

    if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.append(canonical);
    }

    canonical.href = url;
}

 
function addStructuredData(title, description, url) {
  if (!url) return;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'SmartShop',
    url,
    description,
  };

  let script = document.querySelector(
    'script[data-smartshop-schema]',
  );

  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.smartshopSchema = 'true';
    document.head.append(script);
  }

  // Trusted Types compatible text insertion
  script.replaceChildren(
    document.createTextNode(JSON.stringify(schema)),
  );
}


export default function decorateSEO() {
    const title = document.title || 'SmartShop';
    const description = getMeta('description');
    console.log("Enter seo --->");
    const image = getProperty('og:image')
        || getMeta('image');

    const canonical = document.querySelector(
        'link[rel="canonical"]',
    )?.href || window.location.href;

    // Canonical URL
    addCanonical(canonical);

    // Open Graph
    addMeta('property', 'og:type', 'website');
    addMeta('property', 'og:site_name', 'SmartShop');
    addMeta('property', 'og:title', title);
    addMeta('property', 'og:description', description);
    addMeta('property', 'og:url', canonical);
    addMeta('property', 'og:image', image);

    // Twitter SEO
    addMeta('name', 'twitter:card', 'summary_large_image');
    addMeta('name', 'twitter:title', title);
    addMeta('name', 'twitter:description', description);
    addMeta('name', 'twitter:image', image);

    // Robots
    if (!getMeta('robots')) {
        addMeta('name', 'robots', 'index, follow');
    }

    // Structured Data
    addStructuredData(title, description, canonical);

    console.info('SmartShop SEO optimization completed.');
}
