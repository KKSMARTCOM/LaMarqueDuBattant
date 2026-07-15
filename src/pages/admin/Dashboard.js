/**
 * Dashboard.js — Layout principal admin redesigné
 * Sidebar moderne avec hiérarchie visuelle claire + layout épuré
 */

import React, { useState } from "react";
import {
  Routes,
  Route,
  Link,
  Outlet,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  FiHome,
  FiShoppingBag,
  FiCalendar,
  FiTag,
  FiFileText,
  FiSettings,
  FiLogOut,
  FiPlus,
  FiShoppingCart,
  FiChevronDown,
  FiMenu,
  FiX,
  FiUsers,
  FiSliders,
} from "react-icons/fi";
import getImagePath from "../../components/getImagePath";
import DashboardHome from "./DashboardHome";
import ArticlesList from "./ArticlesList";
import ArticleForm from "./ArticleForm";
import ProductSheet from "./ProductSheet";
import useChangesCart from "../../hooks/useChangesCart";
import EventsList from "./EventsList";
import EventForm from "./EventForm";
import SiteInfoForm from "./SiteInfoForm";
import AdminUsers from "./AdminUsers";
import AdminCollections from "./AdminCollections";
import AdminFilters from "./AdminFilters";
import AdminParametres from "./AdminParametres";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import AdminToast from "../../components/admin/AdminToast";

/* ─────────────────────────────────────────
   CONSTANTES DE NAVIGATION
───────────────────────────────────────── */
const NAV_ITEMS = [
  { label: "Tableau de bord", path: "/admin",              icon: FiHome,      exact: true },
  { label: "Articles",        path: "/admin/articles",     icon: FiShoppingBag },
  { label: "Événements",      path: "/admin/events",       icon: FiCalendar },
  { label: "Collections",     path: "/admin/collections",  icon: FiTag },
  { label: "Filtres",         path: "/admin/filters",      icon: FiSliders },
  { label: "Site & Contenu",  path: "/admin/site-info",    icon: FiFileText },
  { label: "Utilisateurs",    path: "/admin/users",        icon: FiUsers },
];

/* ─────────────────────────────────────────
   SIDEBAR
───────────────────────────────────────── */
const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { count, openModal } = useChangesCart();
  const { logout } = useAuth();
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname === item.path || location.pathname.startsWith(item.path + "/");
  };

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-30 h-screen w-72 flex flex-col
          bg-[#0F1117] border-r border-[#1E2130]
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:relative lg:translate-x-0 lg:z-auto
        `}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-[#1E2130]">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden flex-shrink-0">
              <ImageWithFallback
                src={getImagePath("LOGO_LMDB_noir_sb.png", "logo")}
                fallbackSrc="/LOGO_LMDB_noir_sb.png"
                alt="LMDB"
                className="w-6 h-6 object-contain brightness-0 invert"
              />
            </div>
            <div>
              <p className="text-white text-sm font-bold leading-tight">La Marque</p>
              <p className="text-[#6B7594] text-xs leading-tight">du Battant</p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[#6B7594] hover:text-white hover:bg-white/10 transition-colors"
          >
            <FiX size={16} />
          </button>
        </div>

        {/* ── Actions rapides ── */}
        <div className="px-3 pt-4 pb-3 border-b border-[#1E2130] space-y-1.5">
          {/* Nouveau (dropdown) */}
          <div className="relative">
            <button
              onClick={() => setNewMenuOpen(!newMenuOpen)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
            >
              <span className="flex items-center gap-2">
                <FiPlus size={16} />
                Créer nouveau
              </span>
              <FiChevronDown
                size={14}
                className={`transition-transform duration-200 ${newMenuOpen ? "rotate-180" : ""}`}
              />
            </button>
            {newMenuOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#1A1D27] border border-[#252836] rounded-lg shadow-xl z-50 overflow-hidden">
                <Link
                  to="/admin/articles/nouveau"
                  onClick={() => { setNewMenuOpen(false); onClose(); }}
                  className="flex items-center gap-2.5 px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <FiShoppingBag size={16} className="text-indigo-400" />
                  Nouvel article
                </Link>
                <Link
                  to="/admin/events/nouveau"
                  onClick={() => { setNewMenuOpen(false); onClose(); }}
                  className="flex items-center gap-2.5 px-4 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors border-t border-[#252836]"
                >
                  <FiCalendar size={16} className="text-indigo-400" />
                  Nouvel événement
                </Link>
              </div>
            )}
          </div>

          {/* Panier de modifications */}
          <button
            onClick={openModal}
            className="relative w-full flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#252836] text-[#A0A9C4] hover:text-white hover:bg-white/5 text-sm font-medium transition-colors"
          >
            <FiShoppingCart size={16} />
            <span>Panier de modifications</span>
            {count > 0 && (
              <span className="ml-auto flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold">
                {count}
              </span>
            )}
          </button>
        </div>

        {/* ── Navigation principale ── */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="px-3 mb-2 text-xs font-semibold text-[#3D4460] uppercase tracking-widest">
            Navigation
          </p>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-all duration-150
                  ${active
                    ? "bg-indigo-600/15 text-white border border-indigo-500/20"
                    : "text-[#6B7594] hover:text-[#C4CAE0] hover:bg-white/5 border border-transparent"
                  }`}
              >
                <item.icon
                  size={18}
                  className={active ? "text-indigo-400" : "text-[#4A5170]"}
                />
                {item.label}
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Section bas ── */}
        <div className="px-3 pb-5 pt-2 border-t border-[#1E2130] space-y-0.5">
          <Link
            to="/admin/parametres"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-colors
              ${location.pathname === "/admin/parametres"
                ? "bg-white/10 text-white"
                : "text-[#6B7594] hover:text-[#C4CAE0] hover:bg-white/5"
              }`}
          >
            <FiSettings size={18} className="text-[#4A5170]" />
            Paramètres
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-[#6B7594] hover:text-red-400 hover:bg-red-500/5 transition-colors"
          >
            <FiLogOut size={18} />
            Se déconnecter
          </button>
        </div>
      </aside>
    </>
  );
};

/* ─────────────────────────────────────────
   TOPBAR
───────────────────────────────────────── */
const Topbar = ({ onMenuOpen }) => {
  const location = useLocation();
  const { count, openModal } = useChangesCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Titre dynamique basé sur la route
  const getPageTitle = () => {
    const p = location.pathname;
    if (p === "/admin")                               return "Tableau de bord";
    if (p.startsWith("/admin/articles/nouveau"))      return "Nouvel article";
    if (p.match(/\/admin\/articles\/\d+\/modifier/))  return "Modifier l'article";
    if (p.match(/\/admin\/articles\/\d+$/))           return "Fiche produit";
    if (p.startsWith("/admin/articles"))              return "Articles";
    if (p.startsWith("/admin/events/nouveau"))        return "Nouvel événement";
    if (p.match(/\/admin\/events\/\d+\/modifier/))    return "Modifier l'événement";
    if (p.startsWith("/admin/events"))                return "Événements";
    if (p.startsWith("/admin/collections"))           return "Collections";
    if (p.startsWith("/admin/filters"))               return "Filtres produits";
    if (p.startsWith("/admin/site-info"))             return "Site & Contenu";
    if (p.startsWith("/admin/users"))                 return "Utilisateurs";
    if (p.startsWith("/admin/parametres"))            return "Paramètres";
    return "Administration";
  };

  return (
    <header className="h-16 flex items-center justify-between px-4 lg:px-6 bg-white border-b border-[#E5E9F2] flex-shrink-0">
      {/* Gauche */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuOpen}
          className="lg:hidden p-2 rounded-lg text-[#6B7594] hover:text-[#1A1D27] hover:bg-[#F1F4F9] transition-colors"
        >
          <FiMenu size={20} />
        </button>
        <h1 className="text-lg font-semibold text-[#1A1D27]">{getPageTitle()}</h1>
      </div>

      {/* Droite */}
      <div className="flex items-center gap-2">
        {count > 0 && (
          <button
            onClick={openModal}
            className="relative flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-base font-medium hover:bg-amber-100 transition-colors"
          >
            <FiShoppingCart size={16} />
            <span className="hidden sm:inline">Modifications en attente</span>
            <span className="flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-white text-xs font-bold">
              {count}
            </span>
          </button>
        )}
        <div
          className="w-11 h-11 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center cursor-pointer hover:bg-indigo-200 transition-colors"
          onClick={() => navigate('/admin/parametres')}
          title="Paramètres du compte"
        >
          <span className="text-indigo-700 text-base font-bold">
            {(user?.prenom?.[0] || user?.email?.[0] || 'A').toUpperCase()}
          </span>
        </div>
      </div>
    </header>
  );
};

/* ─────────────────────────────────────────
   LAYOUT PRINCIPAL
───────────────────────────────────────── */
const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-[#F8F9FC]">
      {/* Sidebar — fixe, ne scrolle pas */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Zone principale — flex colonne, hauteur contrainte */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
        <Topbar onMenuOpen={() => setSidebarOpen(true)} />
        {/* Main — seule zone scrollable */}
        <main className="flex-1 min-h-0 overflow-hidden">
          <div className="h-full w-full max-w-[1600px] mx-auto p-4 md:p-6 pb-10">
            {/* innerScroll: constrained scroll area for page content */}
            <div className="h-full min-h-0 overflow-y-auto pr-1">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      {/* Toast notifications globales */}
      <AdminToast />
    </div>
  );
};

/* ─────────────────────────────────────────
   ROUTES
───────────────────────────────────────── */
const Dashboard = () => {
  return (
    <Routes>
      <Route path="/" element={<DashboardLayout />}>
        <Route index element={<DashboardHome />} />
        <Route path="articles">
          <Route index element={<ArticlesList />} />
          <Route path="nouveau" element={<ArticleForm />} />
          <Route path=":id/modifier" element={<ArticleForm />} />
          <Route path=":id" element={<ProductSheet />} />
        </Route>
        <Route path="events">
          <Route index element={<EventsList />} />
          <Route path="nouveau" element={<EventForm />} />
          <Route path=":id/modifier" element={<EventForm />} />
        </Route>
        <Route path="site-info"   element={<SiteInfoForm />} />
        <Route path="collections" element={<AdminCollections />} />
        <Route path="filters"     element={<AdminFilters />} />
        <Route path="users"       element={<AdminUsers />} />
        <Route path="parametres" element={<AdminParametres />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
};

export default Dashboard;
