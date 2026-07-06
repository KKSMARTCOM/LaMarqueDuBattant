import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
// Composants partagés
import NavigationColumn from "./MegaMenu/NavigationColumn";
import ProductCards from "./MegaMenu/ProductCards";
import FeaturedImage from "./MegaMenu/FeaturedImage";
import FooterLinks from "./MegaMenu/FooterLinks";

// Configuration des menus
const MENU_CONFIG = {
  // Configuration pour le menu HOMMES
  HOMMES: {
    title: "HOMMES",
    navigationLinks: [
      { label: "Nouveautés", value: "/hommes?filter=nouveautes" },
      { label: "Vêtements", value: "/hommes?categorie=vetements" },
      { label: "Chaussures", value: "/hommes?categorie=chaussures" },
      { label: "Accessoires", value: "/hommes?categorie=accessoires" },
      { label: "Collection", value: "/collection" },
      { label: "Tous les produits", value: "/hommes" },
    ],
    featuredImage: "hommes-header.jpg",
    featuredButtonText: "DÉCOUVREZ LA COLLECTION HOMME",
    featuredButtonUrl: "/hommes",
  },

  // Configuration pour le menu FEMMES
  FEMMES: {
    title: "FEMMES",
    navigationLinks: [
      { label: "Nouveautés", value: "/femmes?filter=nouveautes" },
      { label: "Vêtements", value: "/femmes?categorie=vetements" },
      { label: "Chaussures", value: "/femmes?categorie=chaussures" },
      { label: "Accessoires", value: "/femmes?categorie=accessoires" },
      { label: "Collection", value: "/collection" },
      { label: "Tous les produits", value: "/femmes" },
    ],
    featuredImage: "femmes-header.jpg",
    featuredButtonText: "DÉCOUVREZ LA COLLECTION FEMME",
    featuredButtonUrl: "/femmes",
  },

  // Configuration pour le menu SALE
  SALE: {
    title: "SOLDES",
    navigationLinks: [
      { label: "Hommes", value: "/hommes?filter=solde" },
      { label: "Femmes", value: "/femmes?filter=solde" },
      { label: "Accessoires", value: "/accessoires?filter=solde" },
      { label: "Jusqu'à -50%", value: "/soldes?discount=50" },
      { label: "Toutes les promos", value: "/soldes" },
    ],
    featuredImage: "sale-header.jpg",
    featuredButtonText: "VOIR TOUTES LES PROMOTIONS",
    featuredButtonUrl: "/soldes",
  },

  // Configuration pour le menu COLLECTION
  COLLECTION: {
    title: "COLLECTION",
    navigationLinks: [
      { label: "Nouvelle collection", value: "/collection/nouvelle" },
      { label: "Été", value: "/collection/ete" },
      { label: "Hiver", value: "/collection/hiver" },
      { label: "Automne", value: "/collection/automne" },
      { label: "Printemps", value: "/collection/printemps" },
    ],
    featuredImage: "collection-header.jpg",
    featuredButtonText: "DÉCOUVREZ NOTRE COLLECTION",
    featuredButtonUrl: "/collection",
  },

  // Configuration pour le menu ÉVÉNEMENT
  EVENEMENTS: {
    title: "ÉVÉNEMENTS",
    navigationLinks: [
      { label: "Tous les événements", value: "all" },
      { label: "Événements à venir", value: "futurs" },
      { label: "Événements passés", value: "passe" },
      { label: "Défilés", value: "defiles" },
      { label: "Expositions", value: "expositions" },
      { label: "Autres événements", value: "autres" },
    ],
    featuredImage: "evenements-header.jpg",
    featuredButtonText: "VOIR TOUS LES ÉVÉNEMENTS",
    featuredButtonUrl: "/evenements",
  },
};

// Configuration des liens du pied de page
const FOOTER_LINKS = [
  { label: "HOMMES", url: "/hommes" },
  { label: "FEMMES", url: "/femmes" },
  { label: "ACCESSOIRES", url: "/accessoires" },
  { label: "COLLECTION", url: "/collection" },
  { label: "ÉVÉNEMENTS", url: "/evenements" },
  { label: "SOLDES", url: "/soldes" },
];

/**
 * MegaMenu - Composant principal du menu déroulant
 *
 * @param {Object} props - Les propriétés du composant
 * @param {string} props.menu - Le menu actuellement sélectionné (ex: 'HOMMES', 'FEMMES', 'SALE')
 * @param {Array} props.articles - Liste des articles à afficher
 * @param {boolean} props.loading - État de chargement
 * @returns {JSX.Element} Le composant MegaMenu rendu
 */
export default function MegaMenu({ menu, articles, loading }) {
  // =========================================================================
  // ÉTATS
  // =========================================================================

  // Récupération de la configuration du menu actif
  const menuConfig = MENU_CONFIG[menu] || {};
  /**
   * État pour la gestion des événements
   */
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [selectedEventFilter, setSelectedEventFilter] = useState("futurs");

  /**
   * État pour la gestion des collections
   */
  const [collections, setCollections] = useState([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  /**
   * Hook de navigation
   */
  const navigate = useNavigate();

  /**
   * Options de filtrage pour les événements
   * @type {Array<{label: string, value: string}>}
   */
  const eventFilters = [
    { label: "Futurs", value: "futurs" },
    { label: "Récents", value: "recents" },
    { label: "Il y a un mois", value: "mois" },
    { label: "Passé", value: "passe" },
  ];

  /**
   * Récupère toutes les images de toutes les collections visibles
   * @type {Array}
   */
  const allCollectionImages = collections.flatMap((col) =>
    (col.images || []).map((img) => ({
      ...img,
      collectionNom: col.nom,
    })),
  );

  // =========================================================================
  // EFFETS
  // =========================================================================

  /**
   * Charge les événements lorsque le menu 'ÉVÉNEMENTS' est sélectionné
   */
  useEffect(() => {
    if (menu === "EVENEMENTS") {
      setEventsLoading(true);
      fetch("/data/events.json")
        .then((res) => res.json())
        .then((data) => {
          setEvents(data);
          setEventsLoading(false);
        })
        .catch((error) => {
          console.error("Erreur lors du chargement des événements:", error);
          setEventsLoading(false);
        });
    }
  }, [menu]);

  // =========================================================================
  // EFFETS (suite)
  // =========================================================================

  /**
   * Charge les collections lorsque le menu 'COLLECTION' est sélectionné
   */
  useEffect(() => {
    if (menu === "COLLECTION") {
      setCollectionsLoading(true);
      fetch("/data/collection.json")
        .then((res) => res.json())
        .then((data) => {
          setCollections(data.filter((col) => col.visible !== false));
          setCollectionsLoading(false);
        })
        .catch((error) => {
          console.error("Erreur lors du chargement des collections:", error);
          setCollectionsLoading(false);
        });
    }
  }, [menu]);

  /**
   * Gère le diaporama automatique pour les collections
   */
  useEffect(() => {
    if (menu !== "COLLECTION" || allCollectionImages.length < 2) return;

    const interval = setInterval(() => {
      setImageIndex((idx) => (idx + 1) % allCollectionImages.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [menu, allCollectionImages.length]);

  /**
   * Réinitialise l'index de l'image lors du changement de menu
   */
  useEffect(() => {
    setImageIndex(0);
  }, [menu]);

  // =========================================================================
  // DONNÉES CALCULÉES
  // =========================================================================

  /**
   * Configuration du menu actif avec les données dynamiques
   */
  const activeMenu = useMemo(() => {
    const config = { ...(MENU_CONFIG[menu] || {}) };

    // Personnalisations spécifiques au menu
    if (menu === "COLLECTION" && collections.length > 0) {
      // Ajout des cartes de collection
      config.collectionCards =
        collections.length > 1
          ? [
              { ...collections[1]?.images?.[0], nom: collections[0]?.nom },
              { ...collections[2]?.images?.[0], nom: collections[1]?.nom },
            ]
          : collections[0]?.images?.slice(0, 2).map((img) => ({
              ...img,
              nom: collections[0]?.nom,
            })) || [];
    }

    // Filtrage des événements pour le menu ÉVÉNEMENTS
    if (menu === "EVENEMENTS") {
      config.filteredEvents = events
        .filter((event) => {
          const eventDate = new Date(event.date);
          const now = new Date();

          switch (selectedEventFilter) {
            case "futurs":
              return eventDate >= now;
            case "passe":
              return eventDate < now;
            case "mois":
              const oneMonthAgo = new Date();
              oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
              return eventDate >= oneMonthAgo && eventDate <= now;
            case "recents":
              return eventDate <= now;
            default:
              return true;
          }
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 2); // On ne garde que les 2 prochains événements
    }

    return config;
  }, [menu, collections, events, selectedEventFilter]);

  // =========================================================================
  // RENDU
  // =========================================================================

  // Si pas de menu sélectionné, on ne rend rien
  if (!menu) return null;

  // Rendu du menu COLLECTION
  if (menu === "COLLECTION") {
    return (
      <div className="fixed left-0 right-0 top-[100px] bg-white shadow-lg z-50 h-[calc(100vh-100px)] overflow-y-auto">
        <div className="flex-1 flex px-12 py-10 justify-start animate-mega-menu-content h-full relative pr-[340px]">
          {/* Colonne de navigation */}
          <NavigationColumn
            title={activeMenu.title}
            links={activeMenu.navigationLinks}
            className="mr-12"
          />

          {/* Cartes de collection */}
          <div className="flex-1">
            {collectionsLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500">
                  Chargement des collections...
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-6">
                {activeMenu.collectionCards?.map((card, index) => (
                  <div key={index} className="relative group cursor-pointer">
                    <img
                      src={card.image}
                      alt={card.nom}
                      className="w-full h-64 object-cover"
                    />
                    <div className="mt-2 text-sm font-medium">{card.nom}</div>
                    <div className="text-xs text-gray-500">Découvrir</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Image en vedette */}
          <FeaturedImage
            image={activeMenu.featuredImage}
            alt={activeMenu.title}
            buttonText="DÉCOUVRIR"
            buttonUrl={activeMenu.featuredButtonUrl}
            className="absolute right-0 top-0 h-full"
          />
        </div>

        {/* Liens du pied de page */}
        <FooterLinks links={FOOTER_LINKS} />
      </div>
    );
  }

  // Rendu du menu ÉVÉNEMENTS
  if (menu === "EVENEMENTS") {
    return (
      <div className="fixed left-0 right-0 top-[100px] bg-white shadow-lg z-50 h-[calc(100vh-100px)] overflow-y-auto">
        <div className="flex-1 flex px-12 py-10 justify-start animate-mega-menu-content h-full relative pr-[340px]">
          {/* Colonne de navigation */}
          <div className="flex flex-col mr-12">
            <NavigationColumn
              title={activeMenu.title}
              links={activeMenu.navigationLinks}
              className="mb-8"
            />

            {/* Filtres d'événements */}
            <div className="mt-6">
              <h4 className="text-sm font-medium mb-3">FILTRER PAR</h4>
              <div className="space-y-2">
                {eventFilters.map((filter) => (
                  <div key={filter.value} className="flex items-center">
                    <input
                      type="radio"
                      id={`filter-${filter.value}`}
                      name="event-filter"
                      checked={selectedEventFilter === filter.value}
                      onChange={() => setSelectedEventFilter(filter.value)}
                      className="mr-2"
                    />
                    <label
                      htmlFor={`filter-${filter.value}`}
                      className="text-sm cursor-pointer"
                    >
                      {filter.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Liste des événements */}
          <div className="flex-1">
            {eventsLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500">
                  Chargement des événements...
                </div>
              </div>
            ) : (
              <div className="grid gap-6">
                {activeMenu.filteredEvents?.map((event, index) => (
                  <div key={index} className="border-b pb-4">
                    <div className="text-sm text-gray-500">
                      {new Date(event.date).toLocaleDateString("fr-FR", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </div>
                    <h3 className="text-lg font-medium">{event.title}</h3>
                    <p className="text-sm text-gray-600">{event.description}</p>
                    <button
                      className="mt-2 text-sm text-blue-600 hover:underline"
                      onClick={() => navigate(`/evenements/${event.id}`)}
                    >
                      En savoir plus
                    </button>
                  </div>
                ))}

                {!eventsLoading &&
                  (!activeMenu.filteredEvents ||
                    activeMenu.filteredEvents.length === 0) && (
                    <div className="text-gray-500 text-center py-8">
                      Aucun événement à afficher pour le moment.
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Image en vedette */}
          <FeaturedImage
            image={activeMenu.featuredImage}
            alt={activeMenu.title}
            buttonText="VOIR TOUS LES ÉVÉNEMENTS"
            buttonUrl={activeMenu.featuredButtonUrl}
            className="absolute right-0 top-0 h-full"
          />
        </div>

        {/* Liens du pied de page */}
        <FooterLinks links={FOOTER_LINKS} />
      </div>
    );
  }

  // Rendu par défaut pour les autres menus (HOMMES, FEMMES, SALE)
  return (
    <div className="fixed left-0 right-0 top-[100px] bg-white shadow-lg z-50 h-[calc(100vh-100px)] overflow-y-auto">
      <div className="flex-1 flex px-12 py-10 justify-start animate-mega-menu-content h-full relative pr-[340px]">
        {/* Colonne de navigation */}
        <NavigationColumn
          title={activeMenu.title}
          links={activeMenu.navigationLinks}
          className="mr-12"
        />

        {/* Cartes de produits */}
        <div className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-gray-500">Chargement des produits...</div>
            </div>
          ) : (
            <ProductCards
              products={articles?.slice(0, 4) || []} // Limite à 4 produits
              onAddToCart={(product) =>
                console.log("Ajouter au panier:", product)
              }
              className="grid grid-cols-2 gap-6"
            />
          )}
        </div>

        {/* Image en vedette */}
        <FeaturedImage
          image={activeMenu.featuredImage}
          alt={activeMenu.title}
          buttonText={activeMenu.featuredButtonText}
          buttonUrl={activeMenu.featuredButtonUrl}
          className="absolute right-0 top-0 h-full"
        />
      </div>

      {/* Liens du pied de page */}
      <FooterLinks links={FOOTER_LINKS} />
    </div>
  );
}
