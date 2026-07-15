/**
 * EventsList.js — Liste des événements redesignée
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiExternalLink,
  FiCalendar,
  FiMapPin,
} from "react-icons/fi";
import { getAllEvents } from "../../services/eventService";
import getImagePath from "../../components/getImagePath";
import Loader from "../../components/Loader";
import useChangesCart from "../../hooks/useChangesCart";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import ConfirmModal from "../../components/admin/ConfirmModal";

/* ── Places badge ── */
const PlacesBadge = ({ places }) => {
  if (typeof places !== "number")
    return <span className="text-[#D0D7E6] text-base">—</span>;
  if (places === 0)
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-red-50 text-red-600 border border-red-100">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        Complet
      </span>
    );
  if (places <= 10)
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-amber-50 text-amber-700 border border-amber-100">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        {places} place{places > 1 ? "s" : ""}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
      <span className="w-2 h-2 rounded-full bg-emerald-500" />
      {places} places
    </span>
  );
};

const EventsList = () => {
  const navigate = useNavigate();
  const { count, openModal, addChange } = useChangesCart();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, titre }

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllEvents();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Impossible de charger les événements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadEvents(); }, [refreshKey]);

  const handleQueueDelete = (id, titre) => {
    if (!id) return;
    setConfirmDelete({ id, titre });
  };

  const confirmDoDelete = () => {
    if (!confirmDelete) return;
    addChange({ type: "delete", targetId: confirmDelete.id, resource: "event", source: "EventsList" });
    setConfirmDelete(null);
  };

  const filtered = events.filter((ev) =>
    `${ev.titre || ""} ${ev.type || ""} ${ev.lieu || ""}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (d) => {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    } catch { return d; }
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
            placeholder="Rechercher un événement..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 text-base text-[#1A1D27] bg-white border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors"
          />
        </div>

        {/* Actions contextuelles */}
        <div className="flex items-center gap-1 bg-white border border-[#E5E9F2] rounded-lg p-1.5">
          <EvtActionBtn icon={FiExternalLink} label="Voir sur le site"
            disabled={!selectedEvent} onClick={() => selectedEvent?.id && navigate(`/events/${selectedEvent.id}`)} color="gray" />
          <EvtActionBtn icon={FiEdit2} label="Modifier"
            disabled={!selectedEvent} onClick={() => selectedEvent?.id && navigate(`/admin/events/${selectedEvent.id}/modifier`)} color="indigo" />
          <EvtActionBtn
            icon={FiTrash2}
            label="Supprimer"
            disabled={!selectedEvent}
            onClick={() => selectedEvent && handleQueueDelete(selectedEvent.id, selectedEvent.titre)}
            color="red"
          />
        </div>

        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors"
        >
          <FiRefreshCw size={14} />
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
          to="/admin/events/nouveau"
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all"
        >
          <FiPlus size={18} />
          Nouvel événement
        </Link>
      </div>

      {/* ── Compteur ── */}
      <p className="text-sm text-[#A0A9C4]">
        {filtered.length} événement{filtered.length > 1 ? "s" : ""}
        {searchTerm && ` pour "${searchTerm}"`}
        {selectedEvent && (
          <span className="ml-2 text-indigo-500 font-medium">
            · {selectedEvent.titre} sélectionné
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
                  { label: "Événement", minW: 260 },
                  { label: "Date", minW: 140 },
                  { label: "Lieu", minW: 160 },
                  { label: "Prix", minW: 100 },
                  { label: "Places", minW: 130 },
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <div className="flex flex-col items-center gap-3 text-[#A0A9C4]">
                      <FiCalendar size={30} />
                      <p className="text-base font-medium">Aucun événement trouvé</p>
                      {searchTerm && <p className="text-sm">Essayez avec d'autres mots-clés</p>}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => {
                  const isSelected = selectedEvent?.id === ev.id;
                  return (
                    <tr
                      key={ev.id || ev._id || Math.random()}
                      onClick={() => setSelectedEvent(isSelected ? null : ev)}
                      className={`cursor-pointer border-b border-[#F1F4F9] last:border-0 transition-colors
                        ${isSelected
                          ? "bg-indigo-50/70 border-l-2 border-l-indigo-500"
                          : "hover:bg-[#F8F9FC]"
                        }`}
                    >
                      {/* Événement */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#F1F4F9] overflow-hidden flex-shrink-0">
                            {ev.image ? (
                              <ImageWithFallback
                                className="w-full h-full object-cover"
                                src={getImagePath(ev.image, "events")}
                                alt={ev.titre}
                                fallbackSrc="/placeholder-event.jpg"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <FiCalendar size={20} className="text-[#A0A9C4]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-medium text-[#1A1D27] truncate max-w-[200px]">
                              {ev.titre}
                            </p>
                            {ev.type && (
                              <span className="inline-block mt-1 px-2 py-0.5 bg-violet-50 text-violet-600 text-sm font-medium rounded border border-violet-100">
                                {ev.type}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-base text-[#1A1D27]">
                          <FiCalendar size={15} className="text-[#A0A9C4] flex-shrink-0" />
                          {formatDate(ev.date)}
                        </div>
                        {ev.heureDebut && (
                          <p className="text-sm text-[#A0A9C4] mt-1 pl-6">{ev.heureDebut}</p>
                        )}
                      </td>

                      {/* Lieu */}
                      <td className="px-5 py-4">
                        {ev.lieu ? (
                          <div className="flex items-center gap-2 text-base text-[#6B7594]">
                            <FiMapPin size={14} className="text-[#A0A9C4] flex-shrink-0" />
                            <span className="truncate max-w-[150px]">{ev.lieu}</span>
                          </div>
                        ) : (
                          <span className="text-[#D0D7E6] text-base">—</span>
                        )}
                      </td>

                      {/* Prix */}
                      <td className="px-5 py-4">
                        {ev.price ? (
                          <span className="text-base font-semibold text-[#1A1D27]">{ev.price} €</span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Gratuit
                          </span>
                        )}
                      </td>

                      {/* Places */}
                      <td className="px-5 py-4">
                        <PlacesBadge places={ev.placesLeft} />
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
        title="Supprimer cet événement ?"
        message={`L'événement "${confirmDelete?.titre || ''}" sera ajouté au panier de suppressions. La suppression sera effective après application du panier.`}
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={confirmDoDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
};

/* ── Bouton action icône ── */
const EvtActionBtn = ({ icon: Icon, label, disabled, onClick, color }) => {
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
      className={`p-2.5 rounded-lg transition-colors ${disabled ? "text-[#D0D7E6] cursor-not-allowed" : colors[color] || colors.gray}`}
    >
      <Icon size={18} />
    </button>
  );
};

export default EventsList;
