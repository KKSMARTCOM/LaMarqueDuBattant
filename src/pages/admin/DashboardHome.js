/**
 * DashboardHome.js
 * Dashboard adapté aux données réelles du site (articles + événements).
 * Inspiré du design Salesly : KPIs en ligne, graphique sparkline, top articles, events récents.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiShoppingBag, FiCalendar, FiPackage, FiTag,
  FiArrowRight, FiArrowUpRight, FiArrowDownRight,
  FiPlus, FiDownload, FiMoreVertical, FiAlertCircle,
  FiCheckCircle, FiTruck,
} from 'react-icons/fi';
import { getAllArticles } from '../../services/articleService';
import { getAllEvents } from '../../services/eventService';
import getImagePath from '../../components/getImagePath';
import ImageWithFallback from '../../components/common/ImageWithFallback';

/* ─────────────────────────────────────────
   Helpers
───────────────────────────────────────── */
const formatPrice = (n) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(n || 0);

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Génère des points sparkline aléatoires mais cohérents (seed par clé)
const generateSparkline = (seed, count = 12) => {
  const pts = [];
  let v = 40 + (seed % 30);
  for (let i = 0; i < count; i++) {
    v = Math.max(10, Math.min(90, v + ((((seed * (i + 1)) % 17) - 8))));
    pts.push(v);
  }
  return pts;
};

const toSvgPath = (pts, w = 100, h = 32) => {
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const range = max - min || 1;
  const xs = pts.map((_, i) => (i / (pts.length - 1)) * w);
  const ys = pts.map(v => h - ((v - min) / range) * (h - 4) - 2);
  const path = xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ');
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;
  return { path, area };
};

/* ─────────────────────────────────────────
   Sparkline mini chart
───────────────────────────────────────── */
const Sparkline = ({ seed, color = '#6366F1', fill = 'rgba(99,102,241,0.12)' }) => {
  const pts = generateSparkline(seed);
  const { path, area } = toSvgPath(pts, 80, 28);
  return (
    <svg viewBox="0 0 80 28" className="w-24 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d={area} fill={fill} />
      <path d={path} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/* ─────────────────────────────────────────
   KPI Card — style ligne (comme la maquette)
───────────────────────────────────────── */
const KpiCard = ({ title, value, sub, icon: Icon, iconBg, iconColor, trend, seed, sparkColor, sparkFill, to }) => (
  <Link to={to || '#'} className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-6 hover:shadow-[0_4px_12px_0_rgba(0,0,0,.08)] transition-shadow flex flex-col gap-4 group">
    <div className="flex items-start justify-between">
      <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
        <Icon size={20} className={iconColor} />
      </div>
      <Sparkline seed={seed} color={sparkColor} fill={sparkFill} />
    </div>
    <div>
      <p className="text-sm font-medium text-[#6B7594] mb-1.5">{title}</p>
      <p className="text-3xl font-bold text-[#1A1D27] leading-tight">{value}</p>
    </div>
    <div className="flex items-center justify-between pt-1 border-t border-[#F1F4F9]">
      <p className="text-sm text-[#A0A9C4]">{sub}</p>
      {trend != null && (
        <span className={`flex items-center gap-0.5 text-xs font-semibold px-1.5 py-1 rounded-full
          ${trend >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'}`}>
          {trend >= 0 ? <FiArrowUpRight size={12} /> : <FiArrowDownRight size={12} />}
          {Math.abs(trend)}%
        </span>
      )}
    </div>
  </Link>
);

/* ─────────────────────────────────────────
   Stock badge
───────────────────────────────────────── */
const StockBadge = ({ qty }) => {
  if (qty === 0 || qty == null)
    return <span className="px-2.5 py-1 text-sm font-medium rounded-full bg-red-50 text-red-600 border border-red-100">Rupture</span>;
  if (qty < 10)
    return <span className="px-2.5 py-1 text-sm font-medium rounded-full bg-amber-50 text-amber-700 border border-amber-100">Stock limité</span>;
  return <span className="px-2.5 py-1 text-sm font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">En stock</span>;
};

/* ─────────────────────────────────────────
   Bar chart simplifié (catégories)
───────────────────────────────────────── */
const CategoryBar = ({ label, count, total, color }) => {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-base font-medium text-[#1A1D27]">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-[#1A1D27]">{count}</span>
          <span className={`text-sm font-semibold flex items-center gap-0.5 ${color.text}`}>
            <FiArrowUpRight size={14} />{pct}%
          </span>
        </div>
      </div>
      <div className="h-2.5 bg-[#F1F4F9] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${pct}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   Composant principal
───────────────────────────────────────── */
const DashboardHome = () => {
  const [articles, setArticles] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [arts, evts] = await Promise.all([getAllArticles(), getAllEvents()]);
        if (mounted) { setArticles(Array.isArray(arts) ? arts : []); setEvents(Array.isArray(evts) ? evts : []); }
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // ── KPIs calculés depuis les données réelles ──
  const totalArticles = articles.length;
  const totalRevenuePotentiel = articles.reduce((s, a) => s + (Number(a.price) || 0), 0);
  const articlesEnStock = articles.filter(a => (a.stockQuantity ?? 1) > 0).length;
  const articlesEnPromo = articles.filter(a => a.discount_percent > 0).length;
  const totalEvents = events.length;

  // Catégories
  const categoryCounts = articles.reduce((acc, a) => {
    const cat = a.category || 'Non classé';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const catColors = [
    { bar: 'bg-indigo-500', text: 'text-indigo-600' },
    { bar: 'bg-violet-500', text: 'text-violet-600' },
    { bar: 'bg-emerald-500', text: 'text-emerald-600' },
    { bar: 'bg-amber-500', text: 'text-amber-600' },
    { bar: 'bg-sky-500', text: 'text-sky-600' },
  ];

  // Top articles (par prix décroissant, max 6)
  const topArticles = [...articles].sort((a, b) => (b.price || 0) - (a.price || 0)).slice(0, 6);

  // Événements à venir (triés par date)
  const upcomingEvents = [...events]
    .filter(e => e.date && new Date(e.date) >= new Date(Date.now() - 86400000 * 30))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 4);

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (loading) return (
    <div className="flex items-center justify-center min-h-[300px]">
      <div className="flex flex-col items-center gap-3 text-[#A0A9C4]">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        <p className="text-sm">Chargement des données…</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <p className="text-base font-medium text-[#A0A9C4] capitalize mb-1.5">{today}</p>
          <h2 className="text-3xl font-bold text-[#1A1D27]">Tableau de bord</h2>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/articles/nouveau"
            className="flex items-center gap-2 px-5 py-2.5 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.35)] transition-all"
          >
            <FiPlus size={16} />
            Nouvel article
          </Link>
          <Link
            to="/admin/events/nouveau"
            className="flex items-center gap-2 px-5 py-2.5 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors"
          >
            <FiCalendar size={16} />
            Nouvel événement
          </Link>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Articles au catalogue"
          value={totalArticles}
          sub="Tous les produits"
          icon={FiShoppingBag}
          iconBg="bg-indigo-50" iconColor="text-indigo-600"
          trend={12} seed={7} sparkColor="#6366F1" sparkFill="rgba(99,102,241,0.10)"
          to="/admin/articles"
        />
        <KpiCard
          title="Valeur catalogue"
          value={formatPrice(totalRevenuePotentiel)}
          sub="Prix catalogue total"
          icon={FiTag}
          iconBg="bg-violet-50" iconColor="text-violet-600"
          trend={8} seed={13} sparkColor="#7C3AED" sparkFill="rgba(124,58,237,0.10)"
          to="/admin/articles"
        />
        <KpiCard
          title="Articles en stock"
          value={articlesEnStock}
          sub={`${articlesEnPromo} en promotion`}
          icon={FiPackage}
          iconBg="bg-emerald-50" iconColor="text-emerald-600"
          trend={articlesEnStock > 0 ? 5 : -5}
          seed={21} sparkColor="#059669" sparkFill="rgba(5,150,105,0.10)"
          to="/admin/articles"
        />
        <KpiCard
          title="Événements"
          value={totalEvents}
          sub={`${upcomingEvents.length} à venir`}
          icon={FiCalendar}
          iconBg="bg-amber-50" iconColor="text-amber-600"
          trend={3} seed={5} sparkColor="#D97706" sparkFill="rgba(217,119,6,0.10)"
          to="/admin/events"
        />
      </div>

      {/* ── Contenu principal : 2 colonnes ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">

        {/* ── Colonne gauche ── */}
        <div className="space-y-5">

          {/* Top Articles */}
          <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#F1F4F9]">
              <h3 className="text-lg font-semibold text-[#1A1D27]">Top Articles</h3>
              <Link to="/admin/articles" className="flex items-center gap-1.5 text-base font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                Voir tout <FiArrowRight size={16} />
              </Link>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 px-6 py-3.5 bg-[#F8F9FC] border-b border-[#F1F4F9]">
              {['Article', 'Catégorie', 'Prix', 'Promo', 'Statut'].map(h => (
                <span key={h} className="text-sm font-semibold text-[#6B7594] uppercase tracking-wide">{h}</span>
              ))}
            </div>

            {/* Rows */}
            {topArticles.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-[#A0A9C4] gap-2">
                <FiShoppingBag size={26} />
                <p className="text-base">Aucun article</p>
              </div>
            ) : (
              topArticles.map((article, i) => (
                <Link
                  key={article.id}
                  to={`/admin/articles/${article.id}`}
                  className={`grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 items-center px-6 py-4 hover:bg-[#F8F9FC] transition-colors ${i < topArticles.length - 1 ? 'border-b border-[#F1F4F9]' : ''}`}
                >
                  {/* Article */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-[#F1F4F9] overflow-hidden flex-shrink-0">
                      <ImageWithFallback
                        src={getImagePath(article.image, 'products')}
                        fallbackSrc={getImagePath('placeholder.jpg', 'products')}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-medium text-[#1A1D27] truncate">{article.title}</p>
                      <p className="text-sm text-[#A0A9C4]">#{article.id}</p>
                    </div>
                  </div>
                  {/* Catégorie */}
                  <span className="text-base text-[#6B7594] truncate">{article.category || '—'}</span>
                  {/* Prix */}
                  <span className="text-base font-semibold text-[#1A1D27]">{formatPrice(article.price)}</span>
                  {/* Promo */}
                  {article.discount_percent > 0 ? (
                    <div>
                      <span className="text-base font-semibold text-red-500">{formatPrice(article.discount_price)}</span>
                      <span className="ml-1 text-sm text-[#A0A9C4]">-{article.discount_percent}%</span>
                    </div>
                  ) : (
                    <span className="text-[#D0D7E6] text-base">—</span>
                  )}
                  {/* Statut */}
                  <StockBadge qty={article.stockQuantity} />
                </Link>
              ))
            )}
          </div>

          {/* Événements récents */}
          <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#F1F4F9]">
              <h3 className="text-lg font-semibold text-[#1A1D27]">Événements</h3>
              <Link to="/admin/events" className="flex items-center gap-1.5 text-base font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                Voir tout <FiArrowRight size={16} />
              </Link>
            </div>

            {events.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-[#A0A9C4] gap-2">
                <FiCalendar size={26} />
                <p className="text-base">Aucun événement</p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1F4F9]">
                {events.slice(0, 5).map(ev => (
                  <Link key={ev.id} to={`/admin/events/${ev.id}/modifier`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-[#F8F9FC] transition-colors">
                    {/* Image */}
                    <div className="w-12 h-12 rounded-xl bg-[#F1F4F9] overflow-hidden flex-shrink-0">
                      {ev.image ? (
                        <ImageWithFallback
                          src={getImagePath(ev.image, 'events')}
                          fallbackSrc="/placeholder-event.jpg"
                          alt={ev.titre}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FiCalendar size={20} className="text-[#A0A9C4]" />
                        </div>
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-semibold text-[#1A1D27] truncate">{ev.titre}</p>
                      <p className="text-sm text-[#A0A9C4] truncate">{ev.lieu || '—'}</p>
                    </div>
                    {/* Date */}
                    <div className="text-right flex-shrink-0">
                      <p className="text-base font-medium text-[#1A1D27]">{formatDate(ev.date)}</p>
                      {ev.type && (
                        <span className="inline-block mt-1 px-2.5 py-1 bg-violet-50 text-violet-600 text-sm font-medium rounded-full border border-violet-100">
                          {ev.type}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Colonne droite ── */}
        <div className="space-y-5">

          {/* Répartition par catégorie */}
          <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-[#1A1D27]">Catégories</h3>
              <span className="text-base text-[#A0A9C4]">{totalArticles} articles</span>
            </div>
            {topCategories.length === 0 ? (
              <p className="text-base text-[#A0A9C4] text-center py-4">Aucune donnée</p>
            ) : (
              <div className="space-y-5">
                {topCategories.map(([cat, count], i) => (
                  <CategoryBar key={cat} label={cat} count={count} total={totalArticles} color={catColors[i % catColors.length]} />
                ))}
              </div>
            )}
          </div>

          {/* Résumé stock */}
          <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-[#1A1D27]">État du stock</h3>
              <FiMoreVertical size={20} className="text-[#A0A9C4]" />
            </div>
            <div className="space-y-5">
              {[
                {
                  label: 'En stock',
                  icon: FiCheckCircle,
                  iconClass: 'text-emerald-500',
                  count: articles.filter(a => (a.stockQuantity ?? 1) >= 10).length,
                  pct: totalArticles > 0 ? Math.round((articles.filter(a => (a.stockQuantity ?? 1) >= 10).length / totalArticles) * 100) : 0,
                  barClass: 'bg-emerald-500',
                  textClass: 'text-emerald-600',
                },
                {
                  label: 'Stock limité',
                  icon: FiAlertCircle,
                  iconClass: 'text-amber-500',
                  count: articles.filter(a => (a.stockQuantity ?? 1) > 0 && (a.stockQuantity ?? 1) < 10).length,
                  pct: totalArticles > 0 ? Math.round((articles.filter(a => (a.stockQuantity ?? 1) > 0 && (a.stockQuantity ?? 1) < 10).length / totalArticles) * 100) : 0,
                  barClass: 'bg-amber-500',
                  textClass: 'text-amber-600',
                },
                {
                  label: 'Rupture de stock',
                  icon: FiTruck,
                  iconClass: 'text-red-400',
                  count: articles.filter(a => a.stockQuantity === 0).length,
                  pct: totalArticles > 0 ? Math.round((articles.filter(a => a.stockQuantity === 0).length / totalArticles) * 100) : 0,
                  barClass: 'bg-red-400',
                  textClass: 'text-red-500',
                },
              ].map(row => (
                <div key={row.label}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <row.icon size={18} className={row.iconClass} />
                      <span className="text-base font-medium text-[#1A1D27]">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-[#1A1D27]">{row.count}</span>
                      <span className={`text-sm font-semibold flex items-center gap-0.5 ${row.textClass}`}>
                        <FiArrowUpRight size={14} />{row.pct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-[#F1F4F9] rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${row.barClass}`} style={{ width: `${row.pct}%`, transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Promos actives */}
          <div className="bg-gradient-to-br from-indigo-600 to-violet-600 rounded-[14px] p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">Promotions actives</h3>
              <span className="text-4xl font-bold">{articlesEnPromo}</span>
            </div>
            <p className="text-base text-indigo-200 mb-5">
              {articlesEnPromo} article{articlesEnPromo > 1 ? 's' : ''} en promotion sur {totalArticles} au total
            </p>
            <div className="h-2 bg-white/20 rounded-full mb-2">
              <div
                className="h-full bg-white rounded-full"
                style={{ width: `${totalArticles > 0 ? (articlesEnPromo / totalArticles) * 100 : 0}%`, transition: 'width 0.6s ease' }}
              />
            </div>
            <p className="text-sm text-indigo-200 text-right">
              {totalArticles > 0 ? Math.round((articlesEnPromo / totalArticles) * 100) : 0}% du catalogue
            </p>
            <Link
              to="/admin/articles"
              className="mt-5 flex items-center justify-center gap-2 w-full py-3 text-base font-semibold text-indigo-700 bg-white rounded-lg hover:bg-indigo-50 transition-colors"
            >
              Gérer les articles <FiArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
