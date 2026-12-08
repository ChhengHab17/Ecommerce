'use client';
import React, { useEffect } from 'react';
import { useSidebar } from 'apps/admin-ui/src/hook/useSidebar';
import { usePathname } from 'next/navigation';
import Box from '../box';
import Link from 'next/link';
import { Sidebar } from './sidebar.styles';
import {
  Home,
  ListOrdered,
  LogOut,
  PackageSearch,
  SidebarIcon,
  SquarePlus,
} from 'lucide-react';
import SidebarItem from './sidebar.item';
import SideBarMenu from './sidebar.manu';

const SideBarWrapper = () => {
  const { activeSidebar, setActiveSidebar } = useSidebar();
  const pathName = usePathname();

  useEffect(() => {
    setActiveSidebar(pathName);
  }, [pathName, setActiveSidebar]);

  const getIconColor = (route: string) => {
    return activeSidebar === route ? '#0085ff' : '#969696';
  };

  return (
    <Box
      css={{
        height: '100vh',
        zIndex: 202,
        position: 'sticky',
        padding: '8px',
        top: 0,
        overflowY: 'scroll',
        scrollbarWidth: 'none',
      }}
      className="sidebar-wrapper"
    >
      <Sidebar.Header>
        <Box>
          <Link href={'/dashboard'} className="flex justify-center text-center gap-2">
            <SidebarIcon />
            <h3 className="text-xl font-medium text-white">Admin</h3>
          </Link>
        </Box>
      </Sidebar.Header>
      <div className="block my-3 h-full">
        <Sidebar.Body className="body sidebar">
          <SidebarItem
            title="Dashboard"
            icon={<Home color={getIconColor('/dashboard')} />}
            isActive={activeSidebar === '/dashboard'}
            href="/dashboard"
          />
          <div className="mt-2 block">
            <SideBarMenu title="Main Menu">
              <SidebarItem
                title="Orders"
                icon={<ListOrdered color={getIconColor('/dashboard/orders')} />}
                isActive={activeSidebar === '/dashboard/orders'}
                href="/dashboard/orders"
              />
            </SideBarMenu>
            <SideBarMenu title="Products">
              <SidebarItem
                title="Create Product"
                icon={
                  <SquarePlus
                    color={getIconColor('/dashboard/create-product')}
                  />
                }
                isActive={activeSidebar === '/dashboard/create-product'}
                href="/dashboard/create-product"
              />
              <SidebarItem
                title="All Products"
                icon={
                  <PackageSearch
                    color={getIconColor('/dashboard/all-products')}
                  />
                }
                isActive={activeSidebar === '/dashboard/all-products'}
                href="/dashboard/all-products"
              />
            </SideBarMenu>
            <SideBarMenu title="Account">
              <SidebarItem
                title="Logout"
                icon={<LogOut color={getIconColor('/logout')} />}
                isActive={activeSidebar === '/logout'}
                href="/logout"
              />
            </SideBarMenu>
          </div>
        </Sidebar.Body>
      </div>
    </Box>
  );
};

export default SideBarWrapper;
