/**
 * ArticlesList.js — Liste des articles redesignée
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiExternalLink,
  FiEye,
} from "react-icons/fi"; // FiFilter removed — unused
import { getAllArticles } from "../../services/articleService";
import getImagePath from "../../components/getImagePath";
import Loader from "../../components/Loader";
import useChangesCart from "../../hooks/useChangesCart";
import { getCollectionsMap } from "../../services/filterService";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import ConfirmModal from "../../components/admin/ConfirmModal";

/* ── helpers couleurs ── */
const COLOR_MAP = {
  noir: "#000000", blanc: "#FFFFFF", gris: "#808080",
  "gris foncé": "#555555", "gris anthracite": "#333333",
  bleu: "#0000FF", "bleu marine": "#001F3F", rouge: "#FF0000",
  "rouge bordeaux": "#800020", rose: "#FFC0CB", "rose poudré": "#EEC9D2",
  jaune: "#FFFF00", marron: "#8B4513", camel: "#C19A6B", taupe: "#483C32",
  beige: "#F5F5DC", kaki: "#78866B", vert: "#008000", "vert militaire": "#4B5320",
  mauve: "#E0B0FF", "blanc cassé": "#F8F8F0",
};
const norm = (s = "") => s.toString().trim().toLowerCase();
const parseColorEntry = (entry) => {
  if (!entry) return { name: "", code: "" };
  if (typeof entry === "string" && entry.includes(":")) {
    const [name, code] = entry.split(":");
    return { name: name.trim(), code: code.trim() };
  }
  const name = typeof entry === "string" ? entry : entry.name || entry.label || "";
  return { name, code: COLOR_MAP[norm(name)] || name };
};

/* ── stock badge ── */
const StockBadge = ({ qty }) => {
  if (qty === 0)
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-red-50 text-red-600 border border-red-100">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        Rupture
      </span>
    );
  if (qty < 10)
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-amber-50 text-amber-700 border border-amber-100">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        Limité
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      En stock
    </span>
  );
};

const ArticlesList = () => {
  const navigate = useNavigate();
  const { count, openModal, addChange } = useChangesCart();

  const [articles, setArticles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [collectionsMap, setCollectionsMap] = useState({});
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, title }

  const loadArticles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllArticles();
      setArticles(data);
    } catch (err) {
      setError("Impossible de charger les articles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadArticles(); }, [refreshKey]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const map = await getCollectionsMap();
        if (mounted) setCollectionsMap(map || {});
      } catch { if (mounted) setCollectionsMap({}); }
    })();
    return () => { mounted = false; };
  }, []);

  const handleQueueDelete = (id, title) => {
    if (!id) return;
    setConfirmDelete({ id, title });
  };

  const confirmDoDelete = () => {
    if (!confirmDelete) return;
    addChange({ type: "delete", targetId: confirmDelete.id, source: "ArticlesList" });
    setConfirmDelete(null);
  };

  const filteredArticles = articles.filter((a) =>
    `${a.title} ${a.category}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatPrice = (price) =>
    new Intl.NumberFormat("fr-FR", { style: "currency", currency: "XOF" }).format(price);

  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
  };

  if (loading) return <div className="flex justify-center items-center min-h-[400px]"><Loader /></div>;

  if (error) return (
    <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-100 rounded-[10px] text-red-700 text-sm">
      <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
      </svg>
      {error}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Recherche */}
        <div className="relative flex-1 min-w-[260px]">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#A0A9C4]" />
          <input
            type="text"
            placeholder="Rechercher un article..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 text-base text-[#1A1D27] bg-white border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors"
          />
        </div>

        {/* Actions contextuelles sur sélection */}
        <div className="flex items-center gap-1 bg-white border border-[#E5E9F2] rounded-lg p-1.5">
          <ActionBtn icon={FiEye} label="Fiche produit" disabled={!selectedArticle}
            onClick={() => selectedArticle && navigate(`/admin/articles/${selectedArticle.id}`)} color="indigo" />
          <ActionBtn icon={FiEdit2} label="Modifier" disabled={!selectedArticle}
            onClick={() => selectedArticle && navigate(`/admin/articles/${selectedArticle.id}/modifier`)} color="indigo" />
          <ActionBtn icon={FiTrash2} label="Supprimer" disabled={!selectedArticle}
            onClick={() => selectedArticle && handleQueueDelete(selectedArticle.id, selectedArticle.title)} color="red" />
          <ActionBtn icon={FiExternalLink} label="Voir sur le site" disabled={!selectedArticle}
            onClick={() => selectedArticle?.id && navigate(`/produit/${selectedArticle.id}`)} color="gray" />
        </div>

        {/* Boutons d'action globaux */}
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="flex items-center gap-2 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors"
        >
          <FiRefreshCw size={16} />
          <span className="hidden sm:inline">Actualiser</span>
        </button>

        {count > 0 && (
          <button
            onClick={openModal}
            className="relative flex items-center gap-2 px-4 py-3 text-base font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
          >
            Panier
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold">
              {count}
            </span>
          </button>
        )}

        <Link
          to="/admin/articles/nouveau"
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all"
        >
          <FiPlus size={18} />
          Nouvel article
        </Link>
      </div>

      {/* ── Compteur ── */}
      <p className="text-sm text-[#A0A9C4]">
        {filteredArticles.length} article{filteredArticles.length > 1 ? "s" : ""}
        {searchTerm && ` pour "${searchTerm}"`}
        {selectedArticle && (
          <span className="ml-2 text-indigo-500 font-medium">
            · {selectedArticle.title} sélectionné
          </span>
        )}
      </p>

      {/* ── Table ── */}
      <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-[#F8F9FC] border-b border-[#E5E9F2]">
                {[
                  { label: "Article", minW: 240 },
                  { label: "Catégorie", minW: 130 },
                  { label: "Genre", minW: 100 },
                  { label: "Collection", minW: 130 },
                  { label: "Tailles", minW: 150 },
                  { label: "Couleurs", minW: 110 },
                  { label: "Stock", minW: 90 },
                  { label: "Statut", minW: 120 },
                  { label: "Prix", minW: 120 },
                  { label: "Promo", minW: 110 },
                  { label: "Ajouté le", minW: 120 },
                ].map(({ label, minW }) => (
                  <th
                    key={label}
                    style={{ minWidth: minW }}
                    className="px-5 py-4 text-left text-sm font-semibold text-[#6B7594] uppercase tracking-wide whitespace-nowrap"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredArticles.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-14 text-center">
                    <div className="flex flex-col items-center gap-3 text-[#A0A9C4]">
                      <FiSearch size={30} />
                      <p className="text-base font-medium">Aucun article trouvé</p>
                      {searchTerm && (
                        <p className="text-sm">Essayez avec d'autres mots-clés</p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredArticles.map((article, idx) => {
                  const isSelected = selectedArticle?.id === article.id;
                  return (
                    <tr
                      key={article.id}
                      onClick={() => setSelectedArticle(isSelected ? null : article)}
                      className={`cursor-pointer border-b border-[#F1F4F9] last:border-0 transition-colors
                        ${isSelected
                          ? "bg-indigo-50/70 border-l-2 border-l-indigo-500"
                          : "hover:bg-[#F8F9FC]"
                        }`}
                    >
                      {/* Article */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#F1F4F9] overflow-hidden flex-shrink-0">
                            <ImageWithFallback
                              className="w-full h-full object-cover"
                              src={getImagePath(article.image, "products")}
                              fallbackSrc={getImagePath("placeholder.jpg", "products")}
                              alt={article.title}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-medium text-[#1A1D27] truncate max-w-[180px]">
                              {article.title}
                            </p>
                            <p className="text-sm text-[#A0A9C4]">ID #{article.id}</p>
                          </div>
                        </div>
                      </td>

                      {/* Catégorie */}
                      <td className="px-5 py-4">
                        <span className="text-base text-[#1A1D27]">{article.category || "—"}</span>
                      </td>

                      {/* Genre */}
                      <td className="px-5 py-4">
                        <span className="text-base text-[#6B7594]">{article.sexe || "Unisexe"}</span>
                      </td>

                      {/* Collection */}
                      <td className="px-5 py-4">
                        {article.collectionId ? (
                          <span className="text-base text-[#6B7594]">
                            {collectionsMap[Number(article.collectionId)] || `#${article.collectionId}`}
                          </span>
                        ) : (
                          <span className="text-[#D0D7E6] text-base">—</span>
                        )}
                      </td>

                      {/* Tailles */}
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {article.sizes?.length > 0 ? (
                            article.sizes.map((s) => (
                              <span
                                key={s}
                                className="px-2 py-1 bg-[#F1F4F9] text-[#6B7594] text-sm font-medium rounded-md"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-[#D0D7E6] text-base">—</span>
                          )}
                        </div>
                      </td>

                      {/* Couleurs */}
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {article.availableColors?.length > 0 ? (
                            article.availableColors.map((entry, i) => {
                              const { name, code } = parseColorEntry(entry);
                              return (
                                <div
                                  key={i}
                                  className="w-6 h-6 rounded-full border-2 border-white shadow-sm ring-1 ring-[#E5E9F2]"
                                  style={{ backgroundColor: code }}
                                  title={name || code}
                                />
                              );
                            })
                          ) : (
                            <span className="text-[#D0D7E6] text-sm">—</span>
                          )}
                        </div>
                      </td>

                      {/* Stock qty */}
                      <td className="px-5 py-4">
                        <span className="text-base font-semibold text-[#1A1D27]">
                          {article.stockQuantity ?? 0}
                        </span>
                      </td>

                      {/* Statut stock */}
                      <td className="px-5 py-4">
                        <StockBadge qty={article.stockQuantity} />
                      </td>

                      {/* Prix */}
                      <td className="px-5 py-4">
                        <span className="text-base font-semibold text-[#1A1D27]">
                          {formatPrice(article.price)}
                        </span>
                      </td>

                      {/* Promo */}
                      <td className="px-5 py-4">
                        {article.discount_percent > 0 ? (
                          <div>
                            <p className="text-base font-semibold text-red-500">
                              {formatPrice(article.price - (article.price * article.discount_percent) / 100)}
                            </p>
                            <p className="text-sm text-[#A0A9C4]">-{article.discount_percent}%</p>
                          </div>
                        ) : (
                          <span className="text-[#D0D7E6] text-base">—</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4">
                        <span className="text-sm text-[#6B7594]">{formatDate(article.dateAdded)}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal de confirmation suppression ── */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        title="Supprimer cet article ?"
        message={`L'article "${confirmDelete?.title || ''}" sera ajouté au panier de suppressions. La suppression sera effective après application du panier.`}
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={confirmDoDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
};

/* ── Bouton d'action icône ── */
const ActionBtn = ({ icon: Icon, label, disabled, onClick, color }) => {
  const colors = {
    indigo: "text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700",
    red: "text-red-400 hover:bg-red-50 hover:text-red-600",
    gray: "text-[#6B7594] hover:bg-[#F1F4F9] hover:text-[#1A1D27]",
  };
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`p-2.5 rounded-lg transition-colors
        ${disabled
          ? "text-[#D0D7E6] cursor-not-allowed"
          : colors[color] || colors.gray
        }`}
    >
      <Icon size={18} />
    </button>
  );
};

export default ArticlesList;
