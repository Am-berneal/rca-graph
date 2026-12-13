import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Live Dashboard' },
  { to: '/incidents', label: 'Incident History' },
  { to: '/topology', label: 'Topology Config' },
  { to: '/settings', label: 'Settings' },
];

function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-gutter-sm text-on-surface hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 transition-all duration-state-change ease-state-change">
      <img src="/logo-icon.png" alt="" className="w-7 h-7 rounded-full" />
      <span className="font-headline text-title-md text-on-surface">RCA Graph</span>
    </Link>
  );
}

export default function Layout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <header className="w-full border-b border-outline-variant bg-surface sticky top-0 z-20 backdrop-blur supports-[backdrop-filter]:bg-surface/90">
        <div className="max-w-7xl mx-auto px-page-margin h-14 flex items-center justify-between gap-gutter-lg">
          <Logo />
          <nav aria-label="Primary navigation" className="flex items-center gap-gutter-lg">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative py-4 font-body text-body-sm transition-all duration-state-change ease-state-change ${
                    isActive ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-underline"
                        className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-gradient-to-r from-primary to-secondary"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
