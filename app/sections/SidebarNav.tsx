'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RiDashboardLine, RiSearchEyeLine, RiFlashlightLine, RiHistoryLine, RiUserLine, RiMenuLine, RiCloseLine, RiRobot2Line } from 'react-icons/ri';

interface SidebarNavProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: RiDashboardLine },
  { id: 'issue-resolver', label: 'Issue Resolver', icon: RiSearchEyeLine },
  { id: 'action-executor', label: 'Action Executor', icon: RiFlashlightLine },
  { id: 'history', label: 'History', icon: RiHistoryLine },
  { id: 'profile', label: 'Profile', icon: RiUserLine },
];

export default function SidebarNav({ activePage, onNavigate }: SidebarNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: string) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <RiRobot2Line className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">BIZAGENT AI</h1>
            <p className="text-[11px] text-muted-foreground leading-tight">Business Assistant</p>
          </div>
        </div>
      </div>

      <div className="px-3 py-1">
        <div className="h-px bg-border" />
      </div>

      <ScrollArea className="flex-1 px-3 py-2">
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
              >
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="px-3 pb-2">
        <div className="h-px bg-border mb-3" />
        <div className="px-3 pb-4">
          <p className="text-[10px] text-muted-foreground text-center">Powered by Lyzr AI</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 md:hidden w-10 h-10 rounded-xl backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md flex items-center justify-center text-foreground"
      >
        {mobileOpen ? <RiCloseLine className="w-5 h-5" /> : <RiMenuLine className="w-5 h-5" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-64 backdrop-blur-[16px] bg-white/80 border-r border-white/[0.18] shadow-lg transition-transform duration-300 md:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 h-screen flex-shrink-0 backdrop-blur-[16px] bg-white/75 border-r border-white/[0.18]">
        {sidebarContent}
      </aside>
    </>
  );
}
