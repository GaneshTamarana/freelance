"use client";

import React from "react";
import HeaderAvatarSidebar from "../../../_shared/HeaderAvatarSidebar";

/**
 * SellerProfileDropdown
 *
 * Wrapper around the shared, premium HeaderAvatarSidebar component.
 * Scoped here to keep imports clean for SellerWorkspaceHeader, while ensuring
 * the workspace uses the same unified design and mode-switch flow.
 */
export default function SellerProfileDropdown() {
  return <HeaderAvatarSidebar size={9} align="right" mode="seller" />;
}
