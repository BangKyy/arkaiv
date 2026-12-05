import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useMatch } from 'react-router'
import { MotionConfig } from 'motion/react'
import DirectoryProvider from './state/DirectoryProvider'
import GlobalHeader from './components/GlobalHeader'
import GlobalFooter from './components/GlobalFooter'
import LoadingBar from './components/LoadingBar'
import Explore from './pages/Explore'
import StudioListPanel from './pages/StudioListPanel'
import StudioProfile from './pages/StudioProfile'
import About from './pages/About'
import Submit from './pages/Submit'
import NotFound from './pages/NotFound'
import InfoPage from './pages/InfoPage'
import Unsubscribe from './pages/Unsubscribe'
import { useDirectory } from './state/directory'
import { Loading } from './lib/progress'
import t from './i18n/id'

// Admins only, so visitors never download it.
const Admin = lazy(() => import('./pages/Admin'))

/**
 * Information architecture (PRD section 8): four destinations; the homepage introduces
 * the directory (Figma "Home Page").
 *   /                Home ("Beranda"): the About page
 *   /peta            Explore: map + list + filters + summary card
 *   /studio/:slug    Studio profile, a page of its own (stable URL, QR target)
 *   /daftar          Submit, correct or remove a studio (?koreksi=<slug>, ?hapus=<slug>)
 *   /admin           Review queue for those submissions (admins only, not linked)
 *   /faq, /kebijakan-privasi, /syarat-ketentuan, /disclaimer
 *                    Info pages, linked from the footer (InfoPage, i18n `info.pages`)
 *   /berhenti-langganan?token=…
 *                    Unsubscribe from "Kabar arkaiv" (the link in every digest email)
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<About />} />
        <Route path="peta" element={<Explore />}>
          <Route index element={<StudioListPanel />} />
        </Route>
        <Route path="studio/:slug" element={<StudioProfile />} />
        {/* About lived at /tentang before it became the homepage. */}
        <Route path="tentang" element={<Navigate to="/" replace />} />
        <Route path="daftar" element={<Submit />} />
        {t.info.pages.map((p) => (
          <Route key={p.id} path={p.path.slice(1)} element={<InfoPage key={p.id} id={p.id} />} />
        ))}
        <Route path="berhenti-langganan" element={<Unsubscribe />} />
        <Route
          path="admin"
          element={
            <Suspense fallback={<Loading />}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function Shell() {
  const isExplore = Boolean(useMatch('/peta'))
  // The admin dashboard has its own sidebar in place of the site header and footer.
  const isAdmin = Boolean(useMatch('/admin'))
  const site = !isExplore && !isAdmin

  // <main> is the page's scroller and stays mounted across routes, so a new page (say,
  // /daftar from the homepage's CTA) would otherwise open where the last one was scrolled
  // to. A layout effect resets it before the new page is first painted, so it never shows
  // scrolled down, not even for a frame.
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  useLayoutEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [pathname])

  return (
    <MotionConfig reducedMotion="user">
      <DirectoryProvider>
        <div className="app">
          <LoadingBar />
          <a className="skip-link" href="#main">
            Lewati ke konten
          </a>
          {isExplore ? <ExploreHeader /> : !isAdmin && <GlobalHeader />}
          <main ref={mainRef} id="main" className={isExplore ? 'main main--explore' : isAdmin ? 'main main--admin' : 'main main--page'}>
            <Outlet />
            {site && <GlobalFooter />}
          </main>
        </div>
      </DirectoryProvider>
    </MotionConfig>
  )
}

/** The map page's header carries the studio search (Figma SearchBar=True). */
function ExploreHeader() {
  const { filters, setQuery } = useDirectory()
  return (
    <GlobalHeader
      search={{
        value: filters.query,
        onChange: (e) => setQuery(e.target.value),
        placeholder: t.search.placeholder,
        'aria-label': t.search.label,
      }}
    />
  )
}
