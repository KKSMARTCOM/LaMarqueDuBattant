/**
 * App.js
 * 
 * Description :
 * Ce fichier est le composant racine de l'application React.
 * Il configure le routeur principal et définit toutes les routes de l'application.
 *
 * Fonctionnalités principales :
 * - Configuration du routeur React Router
 * - Définition de toutes les routes de l'application
 * - Intégration du panier d'achat
 * - Gestion des états globaux via les Contextes
 *
 * Routes principales :
 * - / : Page d'accueil
 * - /produits : Liste des produits
 * - /produit/:id : Détail d'un produit
 * - /apropos : Page À propos
 * - /events : Liste des événements
 * - /events/:id : Détail d'un événement
 * - /admin/* : Tableau de bord d'administration
 *
 * Composants clés :
 * - Router : Fournit le contexte de routage à toute l'application
 * - Routes/Route : Définit les chemins et les composants associés
 * - CartDrawer : Panier d'achat glissant
 */

import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import React, { useEffect } from "react";
// Import des composants
import Accueil from "../pages/Accueil";
import Produit from "../pages/Produit";
import DetailsProduits from "../pages/DetailsProduits";
import CartDrawer from "./CartDrawer";
import "./App.css";
import Apropos from "../pages/Apropos";
import Events from "../pages/Events";
import DetailsEvent from "../pages/DetailsEvent";
import { useCart } from "./CartContext";
// Import des composants d'administration
import { Dashboard as AdminDashboard } from "../pages/admin";
import Login from "../pages/admin/Login";
import { AuthProvider } from "../context/AuthContext";
import { ChangesCartProvider } from "../context/ChangesCartContext";
import ChangesCartModal from "./admin/ChangesCartModal";
import ProtectedRoute from "./ProtectedRoute";

/**
 * Gère la classe CSS sur #root :
 * - pages publiques (hors /admin) → ajoute "page-public" → scroll normal du body
 * - pages admin                   → retire "page-public" → scroll isolé dans <main>
 */
function RootClassManager() {
  const location = useLocation();
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    const html = document.documentElement;
    if (location.pathname.startsWith('/admin')) {
      root.classList.remove('page-public');
      // prevent page-level scrolling when inside admin layout
      if (document.body) document.body.classList.add('admin-no-scroll');
      if (html) html.classList.add('admin-no-scroll');
    } else {
      root.classList.add('page-public');
      if (document.body) document.body.classList.remove('admin-no-scroll');
      if (html) html.classList.remove('admin-no-scroll');
    }
  }, [location.pathname]);
  return null;
}

function App() {
  // On utilise le contexte global du panier
  const { cartOpen, closeCart } = useCart();

  return (
    <AuthProvider>
      <ChangesCartProvider>
        <Router>
          <RootClassManager />
          <div className="App">
            <Routes>
              {/* Routes publiques */}
              <Route path="/" element={<Accueil />} />
              <Route path="/produits" element={<Produit />} />
              <Route path="/produit/:id" element={<DetailsProduits />} />
              <Route path="/details-produit" element={<DetailsProduits />} />
              <Route path="/apropos" element={<Apropos />} />
              <Route path="/events" element={<Events />} />
              <Route path="/events/:id" element={<DetailsEvent />} />
              
              {/* Routes d'administration */}
              <Route path="/admin/login" element={<Login />} />
              <Route 
                path="/admin/*" 
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                } 
              />
              
              {/* Redirection pour les routes inconnues */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            
            {/* Le CartDrawer utilise le contexte pour s'ouvrir/se fermer */}
            <CartDrawer
              open={cartOpen}
              onClose={closeCart}
            />
            {/* Modale globale du panier de modifications */}
            <ChangesCartModal />
          </div>
        </Router>
      </ChangesCartProvider>
    </AuthProvider>
  );
}

export default App;
