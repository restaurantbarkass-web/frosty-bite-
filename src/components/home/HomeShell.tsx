import React from 'react';

interface HomeShellProps {
  children: React.ReactNode;
}

export const HomeShell: React.FC<HomeShellProps> = ({ children }) => {
  return (
    <div className="w-full min-h-screen bg-[#FAF8F5] text-stone-900">
      <div className="w-full flex flex-col">
        {children}
      </div>
    </div>
  );
};
