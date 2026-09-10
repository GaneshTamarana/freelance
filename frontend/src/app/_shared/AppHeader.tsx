'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import MarketplaceHeader from './MarketplaceHeader';
import SellerWorkspaceHeader from '../seller/components/layout/SellerWorkspaceHeader';
import Navbar from '../freelance-landing/components/Navbar';

export interface AppHeaderProps {
  variant?: 'auto' | 'marketplace' | 'seller' | 'public';
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onBack?: () => void;
  title?: string;
  extraActions?: React.ReactNode;
  showSearch?: boolean;
}

/**
 * Unified application header facade for freelance-web.
 * Automatically chooses the appropriate header (Seller vs Marketplace vs Landing)
 * based on the current route, or can be explicitly controlled via the `variant` prop.
 */
export default function AppHeader({
  variant = 'auto',
  searchQuery,
  setSearchQuery,
  onSearchSubmit,
  onBack,
  title,
  extraActions,
  showSearch = true,
}: AppHeaderProps) {
  const pathname = usePathname();

  if (variant === 'public' || (variant === 'auto' && pathname === '/')) {
    return <Navbar />;
  }

  if (variant === 'seller' || (variant === 'auto' && pathname?.startsWith('/seller'))) {
    return <SellerWorkspaceHeader />;
  }

  return (
    <MarketplaceHeader
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      onSearchSubmit={onSearchSubmit}
      onBack={onBack}
      title={title}
      extraActions={extraActions}
      showSearch={showSearch}
    />
  );
}

// Re-export specific headers from a central location for clear imports
export { MarketplaceHeader, SellerWorkspaceHeader, Navbar as MarketingNavbar };
