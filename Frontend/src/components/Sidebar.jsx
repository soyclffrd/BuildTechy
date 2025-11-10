import { useState, useEffect } from 'react';

const Sidebar = ({ activeTab, setActiveTab, onClose, isOpen, setIsOpen }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'User Management', icon: '👥' },
    { id: 'trainers', label: 'Manage Trainers', icon: '👨‍🏫' },
    { id: 'courses', label: 'Manage Courses', icon: '📚' },
    { id: 'workers', label: 'Manage Workers', icon: '👷' },
    { id: 'reports', label: 'Reports & Certificates', icon: '📈' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  // Handle window resize for mobile
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setIsCollapsed(false); // On mobile, collapsed means hidden
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Determine if sidebar should be visible
  const isVisible = isMobile ? isOpen : true;
  const sidebarWidth = isMobile ? 'w-64' : isCollapsed ? 'w-20' : 'w-64';

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => {
            if (setIsOpen) setIsOpen(false);
            if (onClose) onClose();
          }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white shadow-xl z-50 transition-all duration-300 ease-in-out ${
          isMobile
            ? isVisible
              ? 'translate-x-0'
              : '-translate-x-full'
            : 'translate-x-0'
        } ${sidebarWidth} overflow-hidden`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-red-600 to-pink-600">
            {(!isCollapsed || isMobile) && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-md">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                {!isCollapsed && (
                  <div>
                    <h2 className="text-white font-bold text-lg">Admin Panel</h2>
                    <p className="text-red-100 text-xs">SkillLink</p>
                  </div>
                )}
              </div>
            )}
            {isCollapsed && !isMobile && (
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-md mx-auto">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            )}
            <button
              onClick={() => {
                if (setIsOpen) setIsOpen(false);
                if (onClose) onClose();
              }}
              className="lg:hidden absolute top-4 right-4 text-white hover:bg-white/20 rounded-lg p-1.5 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="flex-1 overflow-y-auto py-4 px-2">
            <ul className="space-y-1">
              {menuItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => {
                      setActiveTab(item.id);
                      if (isMobile) {
                        if (setIsOpen) setIsOpen(false);
                        if (onClose) onClose();
                      }
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                      activeTab === item.id
                        ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md'
                        : 'text-gray-700 hover:bg-gray-100'
                    } ${isCollapsed && !isMobile ? 'justify-center' : ''}`}
                    title={isCollapsed && !isMobile ? item.label : ''}
                  >
                    <span className="text-xl flex-shrink-0">{item.icon}</span>
                    {!isCollapsed && (
                      <span className="font-medium text-sm">{item.label}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Collapse Toggle (Desktop Only) */}
          {!isMobile && (
            <div className="p-4 border-t border-gray-200">
              {!isCollapsed ? (
                <button
                  onClick={() => setIsCollapsed(true)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                  <span className="text-sm font-medium">Collapse</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsCollapsed(false)}
                  className="w-full flex items-center justify-center p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Expand Sidebar"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

