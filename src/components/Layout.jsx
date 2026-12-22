import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import LogoMark from './LogoMark';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Live Dashboard' },
  { to: '/incidents', label: 'Incident History' },
  { to: '/trace', label: 'Algorithm Trace' },
  { to: '/narrative', label: 'Grounded Narrative' },
  { to: '/simulator', label: 'Simulator' },
  { to: '/fix-verification', label: 'Fix Verification' },
  { to: '/business-impact', label: 'Business Impact' },
  { to: '/topology', label: 'Topology Config' },
  { to: '/settings', label: 'Settings' },
];

function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-gutter-sm text-on-surface">
      <LogoMark size={30} />
      <motion.span
        className="font-headline text-title-md text-on-surface"
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        RCA Graph
      </motion.span>
    </Link>
  );
}

export default function Layout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <header className="w-full border-b border-outline-variant bg-surface sticky top-0 z-20 backdrop-blur supports-[backdrop-filter]:bg-surface/90">
        <div className="max-w-7xl mx-auto px-page-margin h-14 flex items-center justify-between gap-gutter-md">
          <Logo />
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-gutter-md overflow-x-auto no-scrollbar px-3 -mx-3 [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]"
          >
            <div className="flex items-center gap-gutter-md shrink-0">
            {NAV_ITEMS.map((item, i) => (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 * i, ease: [0.2, 0, 0, 1] }}
              >
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `relative inline-block whitespace-nowrap py-4 font-body text-body-sm transition-all duration-state-change ease-state-change hover:-translate-y-0.5 ${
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
              </motion.div>
            ))}
            </div>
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
