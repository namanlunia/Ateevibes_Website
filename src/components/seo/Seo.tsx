import React from 'react';
import { Helmet } from 'react-helmet-async';
import { siteConfig } from '../../config/site';
import {
  resolveCanonicalUrl,
  resolveSocialImage,
  resolveSocialImageDimensions,
} from '../../lib/seo';

interface SeoProps {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  children?: React.ReactNode;
}

export const Seo: React.FC<SeoProps> = ({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex = false,
  children,
}) => {
  const fullTitle = title.includes(siteConfig.name) ? title : `${title} | ${siteConfig.name}`;
  const canonicalUrl = resolveCanonicalUrl(path);
  const socialImage = resolveSocialImage(image);
  const imageDimensions = resolveSocialImageDimensions(image);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}

      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={socialImage} />
      <meta property="og:image:width" content={String(imageDimensions.width)} />
      <meta property="og:image:height" content={String(imageDimensions.height)} />
      <meta property="og:image:alt" content={fullTitle} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />

      {children}
    </Helmet>
  );
};
