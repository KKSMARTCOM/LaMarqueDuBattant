/**
 * SiteInfoForm.js — Paramètres du site redesigné (logique métier inchangée)
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiSave, FiArrowLeft, FiTag, FiHome, FiInfo, FiFileText,
  FiSearch, FiTruck, FiRotateCw, FiShield, FiMail, FiCheck, FiAlertCircle,
} from 'react-icons/fi';
import { Tab } from '@headlessui/react';
import AccueilForm from '../../components/admin/page-editors/AccueilForm';
import EventsForm from '../../components/admin/page-editors/EventsForm';
import AproposForm from '../../components/admin/page-editors/AproposForm';
import HeaderForm from '../../components/admin/page-editors/HeaderForm';
import FooterForm from '../../components/admin/page-editors/FooterForm';
import { saveSiteInfo } from '../../services/siteInfoService';

/* ── Shared styles ── */
const inputCls = "block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors";
const labelCls = "block text-base font-medium text-[#1A1D27] mb-2";
const sectionTitleCls = "text-lg font-semibold text-[#1A1D27] pb-4 mb-6 border-b border-[#F1F4F9]";
const cardCls = "bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-7";
const subSectionCls = "pt-6 mt-6 border-t border-[#F1F4F9]";

const NAV_ITEMS = [
  { id: 'brand',        name: 'Marque',            icon: FiTag },
  { id: 'contact',      name: 'Contact',            icon: FiMail },
  { id: 'businessInfo', name: 'Entreprise',         icon: FiHome },
  { id: 'about',        name: 'À propos',           icon: FiInfo },
  { id: 'pageData',     name: 'Contenu des pages',  icon: FiFileText },
  { id: 'seo',          name: 'Référencement',      icon: FiSearch },
  { id: 'legal',        name: 'Légal',              icon: FiShield },
  { id: 'shipping',     name: 'Livraison',          icon: FiTruck },
  { id: 'returns',      name: 'Retours',            icon: FiRotateCw },
];

const SiteInfoForm = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('brand');
  const [activePageTab, setActivePageTab] = useState('Accueil');
  const [additionalSocials, setAdditionalSocials] = useState({});
  const [newSocialName, setNewSocialName] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ type: '', message: '' });
  const [socialModalOpen, setSocialModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    brand: {}, contact: {}, businessInfo: {}, stats: {}, about: {},
    shipping: {}, returns: {}, seo: {}, legal: {}, PageData: {},
    version: '', lastUpdated: ''
  });

  useEffect(() => {
    const fetchBrandInfo = async () => {
      try {
        const response = await fetch('/data/brandInfo.json');
        if (!response.ok) throw new Error('Erreur lors du chargement');
        const data = await response.json();
        const processedData = {
          ...data,
          brand: {
            ...data.brand,
            logo: data.brand.logo && !data.brand.logo.startsWith('http') && !data.brand.logo.startsWith('blob:')
              ? `/images/${data.brand.logo}` : data.brand.logo,
            favicon: data.brand.favicon && !data.brand.favicon.startsWith('http') && !data.brand.favicon.startsWith('blob:')
              ? `/images/${data.brand.favicon}` : data.brand.favicon
          },
          lastUpdated: new Date().toISOString().split('T')[0],
          version: '1.0.0'
        };
        setFormData(prev => ({ ...prev, ...processedData }));
      } catch (error) {
        console.error('Erreur:', error);
        setSaveStatus({ type: 'error', message: 'Erreur lors du chargement des données.' });
      }
    };
    fetchBrandInfo();
  }, []);

  const handleChange = (e, section, subSection = null) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [section]: subSection
        ? { ...prev[section], [subSection]: { ...prev[section][subSection], [name]: value } }
        : { ...prev[section], [name]: value }
    }));
  };

  const handleFileUpload = (e, field, section) => {
    const file = e.target.files[0];
    if (!file) return;
    const fileUrl = URL.createObjectURL(file);
    setFormData(prev => ({
      ...prev,
      [section]: { ...prev[section], [field]: fileUrl, [`${field}File`]: file.name }
    }));
  };

  const saveData = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveStatus({ type: '', message: '' });
    try {
      const dataToSave = {
        ...formData,
        brand: {
          ...formData.brand,
          logo: formData.brand.logoFile || formData.brand.logo?.split('/').pop() || '',
          favicon: formData.brand.faviconFile || formData.brand.favicon?.split('/').pop() || ''
        },
        PageData: formData.PageData || {}
      };
      delete dataToSave.brand.logoFile;
      delete dataToSave.brand.faviconFile;
      const result = await saveSiteInfo(dataToSave);
      if (result.data) {
        setFormData(prev => ({
          ...prev, ...result.data,
          brand: { ...result.data.brand, logo: formData.brand.logo, favicon: formData.brand.favicon }
        }));
      }
      setSaveStatus({ type: result.success ? 'success' : 'error', message: result.message });
      if (result.success) setTimeout(() => setSaveStatus({ type: '', message: '' }), 5000);
      return result.success;
    } catch (error) {
      setSaveStatus({ type: 'error', message: error.message || 'Une erreur est survenue.' });
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [formData, isSaving]);

  React.useEffect(() => {
    return () => {
      Object.values(formData).forEach(section => {
        if (section?.logo?.startsWith('blob:')) URL.revokeObjectURL(section.logo);
        if (section?.favicon?.startsWith('blob:')) URL.revokeObjectURL(section.favicon);
      });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePageDataChange = (page, section, value) => {
    setFormData(prev => {
      if (page === 'Header' || page === 'Footer') {
        const pageData = value.Card || value.SloganBar ? value :
          page === 'Footer' ? { Card: value } : { SloganBar: value };
        return { ...prev, PageData: { ...prev.PageData, [page]: { ...prev.PageData?.[page], ...pageData } } };
      }
      return { ...prev, PageData: { ...prev.PageData, [page]: { ...prev.PageData?.[page], [section]: value } } };
    });
  };

  useEffect(() => { console.log('PageData updated:', formData.PageData); }, [formData.PageData]);

  /* ── Sections renderers ── */
  const renderBrandSection = () => (
    <div className="space-y-6">
      <div className={sectionTitleCls.replace('pb-4 mb-6','pb-3 mb-5')}>
        <h2 className="text-lg font-semibold text-[#1A1D27]">Informations de la marque</h2>
        <p className="text-base text-[#6B7594] mt-1">Gérez le nom, slogan et identité visuelle.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>Nom de la marque <span className="text-red-500">*</span></label>
          <input type="text" name="name" value={formData.brand.name||''} onChange={e=>handleChange(e,'brand')} className={inputCls} required/>
        </div>
        <div>
          <label className={labelCls}>Slogan</label>
          <input type="text" name="slogan" value={formData.brand.slogan||''} onChange={e=>handleChange(e,'brand')} className={inputCls} placeholder="Votre slogan ici"/>
        </div>
      </div>
      <div className={subSectionCls}>
        <h3 className="text-base font-semibold text-[#1A1D27] mb-4">Identité visuelle</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Logo */}
          <div>
            <label className={labelCls}>Logo</label>
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 rounded-xl bg-[#F8F9FC] border-2 border-dashed border-[#E5E9F2] flex items-center justify-center overflow-hidden flex-shrink-0">
                {formData.brand.logo
                  ? <img src={formData.brand.logo} alt="Logo" className="h-full w-full object-contain p-2"/>
                  : <span className="text-[#A0A9C4] text-[10px] text-center px-2">Aperçu</span>}
              </div>
              <div>
                <input type="file" id="logo-upload" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={e=>handleFileUpload(e,'logo','brand')}/>
                <label htmlFor="logo-upload" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:border-[#D0D7E6] hover:text-[#1A1D27] cursor-pointer transition-colors">
                  <FiSave size={13}/>{formData.brand.logo ? 'Remplacer' : 'Téléverser'}
                </label>
                <p className="text-xs text-[#A0A9C4] mt-1.5">PNG, JPG ou SVG — max 2 Mo</p>
              </div>
            </div>
          </div>
          {/* Favicon */}
          <div>
            <label className={labelCls}>Favicon</label>
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl bg-[#F8F9FC] border-2 border-dashed border-[#E5E9F2] flex items-center justify-center overflow-hidden flex-shrink-0">
                {formData.brand.favicon
                  ? <img src={formData.brand.favicon} alt="Favicon" className="h-10 w-10 object-contain"/>
                  : <span className="text-[#A0A9C4] text-[10px] text-center px-1">Aperçu</span>}
              </div>
              <div>
                <input type="file" id="favicon-upload" accept=".ico,image/x-icon,image/png" className="hidden" onChange={e=>handleFileUpload(e,'favicon','brand')}/>
                <label htmlFor="favicon-upload" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:border-[#D0D7E6] hover:text-[#1A1D27] cursor-pointer transition-colors">
                  <FiSave size={13}/>{formData.brand.favicon ? 'Remplacer' : 'Téléverser'}
                </label>
                <p className="text-xs text-[#A0A9C4] mt-1.5">ICO ou PNG (32×32) — max 1 Mo</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContactSection = () => (
    <div className="space-y-6">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">Coordonnées de contact</h2><p className="text-base text-[#6B7594] mt-1">Informations affichées sur le site.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className={labelCls}>Email <span className="text-red-500">*</span></label>
          <input type="email" name="email" value={formData.contact?.email||''} onChange={e=>handleChange(e,'contact')} className={inputCls} required/>
        </div>
        <div>
          <label className={labelCls}>Téléphone</label>
          <input type="tel" name="phone" value={formData.contact?.phone||''} onChange={e=>handleChange(e,'contact')} className={inputCls} placeholder="+229 01 23 45 67 89"/>
        </div>
      </div>
      <div className={subSectionCls}>
        <h3 className="text-base font-semibold text-[#1A1D27] mb-4">Adresse</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[{id:'street',label:'Rue'},{id:'city',label:'Ville'},{id:'postalCode',label:'Code postal'},{id:'country',label:'Pays'}].map(f=>(
            <div key={f.id}>
              <label className={labelCls}>{f.label}</label>
              <input type="text" name={f.id} value={formData.contact?.address?.[f.id]||''} onChange={e=>handleChange(e,'contact','address')} className={inputCls}/>
            </div>
          ))}
        </div>
      </div>
      <div className={subSectionCls}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#1A1D27]">Réseaux sociaux</h3>
          <button type="button" onClick={()=>setSocialModalOpen(true)} className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors">
            <span className="text-lg leading-none">+</span>Ajouter
          </button>
        </div>
        <div className="space-y-3">
          {['instagram','facebook','linkedin','whatsapp'].map(platform=>(
            <div key={platform}>
              <label className={labelCls}>{platform.charAt(0).toUpperCase()+platform.slice(1)}</label>
              <div className="flex rounded-lg overflow-hidden border border-[#E5E9F2] focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition-colors">
                <span className="inline-flex items-center px-3 bg-[#F8F9FC] text-[#A0A9C4] text-sm border-r border-[#E5E9F2]">https://</span>
                <input type="url" name={platform} value={(formData.contact?.socialMedia?.[platform]||'').replace('https://','')}
                  onChange={e=>setFormData(prev=>({...prev,contact:{...prev.contact,socialMedia:{...prev.contact.socialMedia,[platform]:`https://${e.target.value}`}}}))}
                  className="flex-1 px-3 py-2.5 text-sm text-[#1A1D27] bg-white focus:outline-none" placeholder={`${platform}.com/votrenom`}/>
              </div>
            </div>
          ))}
          {Object.entries(additionalSocials).map(([platform,url])=>(
            <div key={platform}>
              <div className="flex items-center justify-between mb-1.5">
                <label className={labelCls+' mb-0'}>{platform.charAt(0).toUpperCase()+platform.slice(1)}</label>
                <button type="button" onClick={()=>{const s={...additionalSocials};delete s[platform];setAdditionalSocials(s);}} className="text-xs text-red-500 hover:text-red-700 font-medium">Supprimer</button>
              </div>
              <div className="flex rounded-lg overflow-hidden border border-[#E5E9F2]">
                <span className="inline-flex items-center px-3 bg-[#F8F9FC] text-[#A0A9C4] text-sm border-r border-[#E5E9F2]">https://</span>
                <input type="url" value={url.replace('https://','')} onChange={e=>setAdditionalSocials(prev=>({...prev,[platform]:`https://${e.target.value}`}))}
                  className="flex-1 px-3 py-2.5 text-sm text-[#1A1D27] bg-white focus:outline-none" placeholder={`${platform}.com/votrenom`}/>
              </div>
            </div>
          ))}
        </div>
        {/* Modal ajout réseau social */}
        {socialModalOpen&&(
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={()=>setSocialModalOpen(false)}/>
            <div className="relative bg-white rounded-[14px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.25)] w-full max-w-md p-6 mx-4">
              <h3 className="text-lg font-semibold text-[#1A1D27] mb-5">Ajouter un réseau social</h3>
              <div className="space-y-4">
                <div>
                  <label className={labelCls}>Nom du réseau</label>
                  <input type="text" placeholder="Ex: Twitter, TikTok…" className={inputCls} value={newSocialName} onChange={e=>setNewSocialName(e.target.value.toLowerCase().replace(/\s+/g,''))}/>
                </div>
                <div>
                  <label className={labelCls}>URL du profil</label>
                  <div className="flex rounded-lg overflow-hidden border border-[#E5E9F2]">
                    <span className="inline-flex items-center px-3 bg-[#F8F9FC] text-[#A0A9C4] text-sm border-r border-[#E5E9F2]">https://</span>
                    <input type="text" placeholder="exemple.com/votrenom" className="flex-1 px-3 py-2.5 text-sm text-[#1A1D27] bg-white focus:outline-none" value={newSocialUrl} onChange={e=>setNewSocialUrl(e.target.value)}/>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={()=>{setSocialModalOpen(false);setNewSocialName('');setNewSocialUrl('');}} className="flex-1 px-4 py-2.5 text-sm font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:border-[#D0D7E6] transition-colors">Annuler</button>
                <button type="button" disabled={!newSocialName||!newSocialUrl}
                  onClick={()=>{if(newSocialName&&newSocialUrl){setAdditionalSocials(prev=>({...prev,[newSocialName]:`https://${newSocialUrl.replace(/^https?:\/\//,'')}`}));setNewSocialName('');setNewSocialUrl('');setSocialModalOpen(false);}}}
                  className="flex-1 px-4 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderBusinessInfoSection = () => (
    <div className="space-y-6">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">Informations légales</h2><p className="text-base text-[#6B7594] mt-1">Informations juridiques de votre entreprise.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[{name:'siret',label:'Numéro SIRET',ph:'123 456 789 00012'},{name:'tvaIntracom',label:'TVA intracommunautaire',ph:'FR 12 123456789'},{name:'rcs',label:'RCS',ph:'Ville + numéro RCS'},{name:'apeCode',label:'Code APE/NAF',ph:'Ex: 1411Z'}].map(f=>(
          <div key={f.name}>
            <label className={labelCls}>{f.label}</label>
            <input type="text" name={f.name} value={formData.businessInfo?.[f.name]||''} onChange={e=>handleChange(e,'businessInfo')} className={inputCls} placeholder={f.ph}/>
          </div>
        ))}
      </div>
      <div className={subSectionCls}>
        <h3 className="text-base font-semibold text-[#1A1D27] mb-4">Informations complémentaires</h3>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Représentant légal</label>
            <input type="text" name="legalRepresentative" value={formData.businessInfo?.legalRepresentative||''} onChange={e=>handleChange(e,'businessInfo')} className={inputCls} placeholder="Nom et prénom"/>
          </div>
          <div>
            <label className={labelCls}>Directeur de la publication</label>
            <input type="text" name="publicationDirector" value={formData.businessInfo?.publicationDirector||''} onChange={e=>handleChange(e,'businessInfo')} className={inputCls} placeholder="Nom et prénom"/>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAboutSection = () => (
    <div className="space-y-6">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">À propos</h2><p className="text-base text-[#6B7594] mt-1">Présentation de la marque et ses valeurs.</p></div>
      <div>
        <label className={labelCls}>Description de la marque</label>
        <textarea name="description" rows={4} value={formData.about?.description||''} onChange={e=>handleChange(e,'about')} className={inputCls} placeholder="Présentez votre marque…"/>
      </div>
      <div>
        <label className={labelCls}>Notre mission</label>
        <textarea name="mission" rows={3} value={formData.about?.mission||''} onChange={e=>handleChange(e,'about')} className={inputCls} placeholder="Quelle est la mission de votre marque ?"/>
      </div>
      <div className={subSectionCls}>
        <h3 className="text-base font-semibold text-[#1A1D27] mb-4">Nos valeurs <span className="text-sm text-[#A0A9C4] font-normal">(max 4)</span></h3>
        <div className="space-y-2">
          {(formData.about?.values||[]).map((value,index)=>(
            <div key={index} className="flex items-center gap-2">
              <input type="text" value={value}
                onChange={e=>{const v=[...formData.about.values];v[index]=e.target.value;setFormData(p=>({...p,about:{...p.about,values:v}}));}}
                className={inputCls} placeholder={`Valeur ${index+1}`}/>
              {(formData.about?.values||[]).length>1&&(
                <button type="button" onClick={()=>{const v=formData.about.values.filter((_,i)=>i!==index);setFormData(p=>({...p,about:{...p.about,values:v}}));}}
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                </button>
              )}
            </div>
          ))}
          {(formData.about?.values||[]).length<4&&(
            <button type="button" onClick={()=>setFormData(p=>({...p,about:{...p.about,values:[...(p.about?.values||[]),'']}})) }
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors mt-2">
              + Ajouter une valeur
            </button>
          )}
        </div>
      </div>
      <div className={subSectionCls}>
        <h3 className="text-base font-semibold text-[#1A1D27] mb-5">Nos réalisations</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {Object.entries(formData.stats||{}).map(([key,value])=>(
            <div key={key} className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-5">
              <label className="block text-sm font-medium text-[#6B7594] mb-2">
                {key==='customersSatisfied'&&'Clients satisfaits'}{key==='productsSold'&&'Produits vendus'}
                {key==='yearsOfExperience'&&"Années d'expérience"}{key==='satisfactionRate'&&'Taux de satisfaction'}
                {key==='ethicQuality'&&'Qualité éthique'}
              </label>
              <div className="flex items-center gap-1">
                <input type="number" value={value} min="0"
                  onChange={e=>setFormData(p=>({...p,stats:{...p.stats,[key]:parseInt(e.target.value)||0}}))}
                  className={inputCls+' text-center font-semibold'}/>
                {(key==='satisfactionRate'||key==='ethicQuality')&&<span className="text-[#6B7594] text-sm font-medium flex-shrink-0">%</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSeoSection = () => (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">SEO & Référencement</h2><p className="text-base text-[#6B7594] mt-1">Optimisez la visibilité de votre site.</p></div>
      <div>
        <label className={labelCls}>Titre par défaut</label>
        <input type="text" value={formData.seo?.defaultTitle||''} onChange={e=>setFormData(p=>({...p,seo:{...p.seo,defaultTitle:e.target.value}}))} className={inputCls} placeholder="Titre dans les résultats de recherche"/>
      </div>
      <div>
        <label className={labelCls}>Description par défaut</label>
        <textarea rows={3} value={formData.seo?.defaultDescription||''} onChange={e=>setFormData(p=>({...p,seo:{...p.seo,defaultDescription:e.target.value}}))} className={inputCls} placeholder="Description dans les résultats de recherche"/>
      </div>
      <div>
        <label className={labelCls}>Mots-clés <span className="text-xs text-[#A0A9C4] font-normal">(séparés par des virgules)</span></label>
        <input type="text" value={(formData.seo?.keywords||[]).join(', ')} onChange={e=>setFormData(p=>({...p,seo:{...p.seo,keywords:e.target.value.split(',').map(k=>k.trim()).filter(k=>k)}}))} className={inputCls} placeholder="mode, vêtements, prêt-à-porter"/>
      </div>
    </div>
  );

  const renderShippingSection = () => (
    <div className="space-y-5">
      <div><h2 className="text-base font-semibold text-[#1A1D27]">Livraison</h2><p className="text-sm text-[#6B7594] mt-0.5">Options et tarifs de livraison.</p></div>
      {['domestic','express','international'].map(key=>{
        const labels={domestic:'Livraison standard',express:'Livraison express',international:'Livraison internationale'};
        const item=formData.shipping?.[key]||{};
        return (
          <div key={key} className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-5">
            <h3 className="text-base font-semibold text-[#1A1D27] mb-4">{labels[key]}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Nom de l'option</label>
                <input type="text" value={item.name||''} onChange={e=>setFormData(p=>({...p,shipping:{...p.shipping,[key]:{...p.shipping?.[key],name:e.target.value}}}))} className={inputCls}/>
              </div>
              <div>
                <label className={labelCls}>Prix (FCFA)</label>
                <input type="number" min="0" step="0.01" value={item.price||0} onChange={e=>setFormData(p=>({...p,shipping:{...p.shipping,[key]:{...p.shipping?.[key],price:parseFloat(e.target.value)||0}}}))} className={inputCls}/>
              </div>
              {key==='domestic'&&(
                <div>
                  <label className={labelCls}>Livraison gratuite à partir de (FCFA)</label>
                  <input type="number" min="0" step="0.01" value={item.freeThreshold||0} onChange={e=>setFormData(p=>({...p,shipping:{...p.shipping,[key]:{...p.shipping?.[key],freeThreshold:parseFloat(e.target.value)||0}}}))} className={inputCls}/>
                </div>
              )}
              <div className={key==='domestic'?'md:col-span-3':'md:col-span-2'}>
                <label className={labelCls}>Délai de livraison</label>
                <input type="text" value={item.deliveryTime||''} onChange={e=>setFormData(p=>({...p,shipping:{...p.shipping,[key]:{...p.shipping?.[key],deliveryTime:e.target.value}}}))} className={inputCls} placeholder="Ex: 2-3 jours ouvrés"/>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderReturnsSection = () => (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">Retours & Remboursements</h2><p className="text-base text-[#6B7594] mt-1">Conditions de retour et délais de remboursement.</p></div>
      <div>
        <label className={labelCls}>Délai de rétractation (jours)</label>
        <input type="number" min="0" value={formData.returns?.period||0} onChange={e=>setFormData(p=>({...p,returns:{...p.returns,period:parseInt(e.target.value)||0}}))} className={inputCls}/>
      </div>
      <div>
        <label className={labelCls}>Conditions de retour</label>
        <textarea rows={3} value={formData.returns?.conditions||''} onChange={e=>setFormData(p=>({...p,returns:{...p.returns,conditions:e.target.value}}))} className={inputCls}/>
      </div>
      <div>
        <label className={labelCls}>Processus de retour</label>
        <textarea rows={3} value={formData.returns?.process||''} onChange={e=>setFormData(p=>({...p,returns:{...p.returns,process:e.target.value}}))} className={inputCls}/>
      </div>
      <div>
        <label className={labelCls}>Délai de remboursement</label>
        <input type="text" value={formData.returns?.refundTime||''} onChange={e=>setFormData(p=>({...p,returns:{...p.returns,refundTime:e.target.value}}))} className={inputCls} placeholder="Ex: Sous 14 jours après réception"/>
      </div>
    </div>
  );

  const renderLegalSection = () => (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold text-[#1A1D27]">Mentions Légales</h2><p className="text-base text-[#6B7594] mt-1">CGV, confidentialité et mentions légales.</p></div>
      {/* Mentions légales */}
      <div className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#1A1D27]">Mentions légales</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className={labelCls}>Éditeur</label><input type="text" value={formData.legal?.mentionsLegales?.editor||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,mentionsLegales:{...p.legal?.mentionsLegales,editor:e.target.value}}}))} className={inputCls}/></div>
          <div><label className={labelCls}>Directeur de la publication</label><input type="text" value={formData.legal?.mentionsLegales?.publicationDirector||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,mentionsLegales:{...p.legal?.mentionsLegales,publicationDirector:e.target.value}}}))} className={inputCls}/></div>
        </div>
        <div><label className={labelCls}>Contenu</label><textarea rows={4} value={formData.legal?.mentionsLegales?.content||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,mentionsLegales:{...p.legal?.mentionsLegales,content:e.target.value}}}))} className={inputCls}/></div>
      </div>
      {/* Confidentialité */}
      <div className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#1A1D27]">Politique de confidentialité</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className={labelCls}>Responsable du traitement</label><input type="text" value={formData.legal?.confidentialite?.dataController||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,confidentialite:{...p.legal?.confidentialite,dataController:e.target.value}}}))} className={inputCls}/></div>
          <div><label className={labelCls}>Délégué à la protection des données</label><input type="email" value={formData.legal?.confidentialite?.dataProtectionOfficer||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,confidentialite:{...p.legal?.confidentialite,dataProtectionOfficer:e.target.value}}}))} className={inputCls}/></div>
        </div>
        <div><label className={labelCls}>Description</label><textarea rows={4} value={formData.legal?.confidentialite?.description||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,confidentialite:{...p.legal?.confidentialite,description:e.target.value}}}))} className={inputCls}/></div>
      </div>
      {/* CGV */}
      <div className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#1A1D27]">Conditions Générales de Vente</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className={labelCls}>Délai de livraison</label><input type="text" value={formData.legal?.cgv?.deliveryTime||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,cgv:{...p.legal?.cgv,deliveryTime:e.target.value}}}))} className={inputCls}/></div>
          <div><label className={labelCls}>Frais de port</label><input type="text" value={formData.legal?.cgv?.shippingCosts||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,cgv:{...p.legal?.cgv,shippingCosts:e.target.value}}}))} className={inputCls}/></div>
        </div>
        <div><label className={labelCls}>Description CGV</label><textarea rows={4} value={formData.legal?.cgv?.description||''} onChange={e=>setFormData(p=>({...p,legal:{...p.legal,cgv:{...p.legal?.cgv,description:e.target.value}}}))} className={inputCls}/></div>
      </div>
    </div>
  );

  const renderPageDataSection = () => {
    const pageData = formData.PageData || {};
    const pageTabs = Object.keys(pageData);
    if (pageTabs.length===0) return <div className="text-center py-12 text-[#A0A9C4] text-base">Aucune donnée de page disponible</div>;
    const renderPageContent = (page) => {
      const content = pageData[page]||{};
      switch(page) {
        case 'Accueil': return <AccueilForm data={content} onChange={(s,v)=>handlePageDataChange(page,s,v)}/>;
        case 'Events': return <EventsForm data={content} onChange={(s,v)=>handlePageDataChange(page,s,v)}/>;
        case 'Apropos': return <AproposForm data={content} onChange={(s,v)=>handlePageDataChange(page,s,v)}/>;
        case 'Header': return <HeaderForm data={content} onChange={v=>handlePageDataChange('Header',null,v)}/>;
        case 'Footer': return <FooterForm data={content} onChange={v=>handlePageDataChange('Footer',null,v)}/>;
        default: return (
          <div className="space-y-3">
            {Object.keys(content).map(s=>(
              <div key={s} className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-4">
                <h4 className="text-sm font-medium text-[#1A1D27] mb-1">{s}</h4>
                <p className="text-xs text-[#6B7594]">{typeof content[s]==='object'?JSON.stringify(content[s],null,2):content[s]}</p>
              </div>
            ))}
          </div>
        );
      }
    };
    return (
      <div className="space-y-5">
        <div><h2 className="text-lg font-semibold text-[#1A1D27]">Contenu des pages</h2><p className="text-base text-[#6B7594] mt-1">Gérez le contenu de chaque page du site.</p></div>
        <Tab.Group selectedIndex={pageTabs.indexOf(activePageTab)} onChange={i=>setActivePageTab(pageTabs[i])}>
          <Tab.List className="flex gap-1 bg-[#F8F9FC] border border-[#E5E9F2] rounded-xl p-1.5 overflow-x-auto">
            {pageTabs.map(page=>(
              <Tab key={page} className={({selected})=>`flex-shrink-0 rounded-lg py-2.5 px-5 text-base font-medium transition-all focus:outline-none ${selected?'bg-white text-[#1A1D27] shadow-[0_1px_3px_0_rgba(0,0,0,.08)]':'text-[#6B7594] hover:text-[#1A1D27] hover:bg-white/60'}`}>
                {page}
              </Tab>
            ))}
          </Tab.List>
          <Tab.Panels>
            {pageTabs.map(page=>(
              <Tab.Panel key={page} className="bg-white rounded-[14px] border border-[#E5E9F2] p-7">
                {renderPageContent(page)}
              </Tab.Panel>
            ))}
          </Tab.Panels>
        </Tab.Group>
      </div>
    );
  };

  const renderSection = () => {
    switch(activeSection) {
      case 'pageData': return renderPageDataSection();
      case 'brand': return renderBrandSection();
      case 'contact': return renderContactSection();
      case 'businessInfo': return renderBusinessInfoSection();
      case 'about': return renderAboutSection();
      case 'shipping': return renderShippingSection();
      case 'returns': return renderReturnsSection();
      case 'seo': return renderSeoSection();
      case 'legal': return renderLegalSection();
      default: return <div className="text-center py-12 text-[#A0A9C4]">Section en cours de développement</div>;
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1A1D27]">Paramètres du site</h2>
          <p className="text-base text-[#6B7594] mt-1">Gérez les informations générales de votre boutique.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Statut de sauvegarde */}
          {saveStatus.message && (
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium
              ${saveStatus.type==='error'
                ?'bg-red-50 text-red-700 border border-red-100'
                :'bg-emerald-50 text-emerald-700 border border-emerald-100'
              }`}>
              {saveStatus.type==='error'
                ?<FiAlertCircle size={16}/>
                :<FiCheck size={16}/>
              }
              {saveStatus.message}
            </div>
          )}
          <button type="button" onClick={()=>navigate(-1)} disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2.5 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] disabled:opacity-50 transition-colors">
            <FiArrowLeft size={16}/>Retour
          </button>
          <button type="button" onClick={saveData} disabled={isSaving}
            className={`flex items-center gap-2 px-5 py-2.5 text-base font-semibold text-white rounded-lg shadow-[0_2px_8px_rgba(99,102,241,0.35)] transition-all
              ${isSaving?'bg-indigo-400 cursor-not-allowed':'bg-indigo-600 hover:bg-indigo-700'}`}>
            {isSaving
              ?<><svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Enregistrement…</>
              :<><FiSave size={16}/>Enregistrer</>
            }
          </button>
        </div>
      </div>

      {/* ── Layout principal ── */}
      <div className="flex gap-6 min-h-[calc(100vh-200px)]">
        {/* ── Sidebar navigation ── */}
        <aside className="w-60 flex-shrink-0">
          <nav className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-2.5 sticky top-4">
            <p className="px-3 pt-2 pb-2 text-xs font-semibold text-[#A0A9C4] uppercase tracking-widest">Sections</p>
            {NAV_ITEMS.map(item=>{
              const active=activeSection===item.id;
              return (
                <button key={item.id} onClick={()=>setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-all duration-150 mb-0.5
                    ${active
                      ?'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      :'text-[#6B7594] hover:text-[#1A1D27] hover:bg-[#F8F9FC] border border-transparent'
                    }`}>
                  <item.icon size={17} className={active?'text-indigo-500':'text-[#A0A9C4]'}/>
                  <span className="text-left">{item.name}</span>
                  {active&&<span className="ml-auto w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0"/>}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ── Contenu principal ── */}
        <div className="flex-1 min-w-0">
          <div className={cardCls}>
            {renderSection()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SiteInfoForm;
