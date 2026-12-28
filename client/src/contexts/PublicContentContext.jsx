import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import axios from '../lib/api';
import { DEFAULT_SITE_CONFIG, mergeSiteConfig, setRuntimeWhatsAppNumber } from '../lib/siteConfig';

const PUBLIC_CONTENT_CACHE_KEY = 'nuurpath.public-content.v4';
const REFRESH_INTERVAL_MS = 45000;

const PublicContentContext = createContext(null);

function sortFeaturedPackages(packages) {
  return [...packages]
    .filter((pkg) => pkg?.isFeatured)
    .sort((firstPackage, secondPackage) => {
      const firstOrder = Number.isFinite(firstPackage?.featuredOrder) ? firstPackage.featuredOrder : Number.MAX_SAFE_INTEGER;
      const secondOrder = Number.isFinite(secondPackage?.featuredOrder) ? secondPackage.featuredOrder : Number.MAX_SAFE_INTEGER;

      if (firstOrder !== secondOrder) {
        return firstOrder - secondOrder;
      }

      if ((firstPackage?.displayOrder || 0) !== (secondPackage?.displayOrder || 0)) {
        return (firstPackage?.displayOrder || 0) - (secondPackage?.displayOrder || 0);
      }

      return (firstPackage?.id || 0) - (secondPackage?.id || 0);
    });
}

function canUseSessionStorage() {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

function readPublicContentCache() {
  const emptyState = {
    packages: [],
    mediaPosts: [],
    services: [],
    siteConfig: DEFAULT_SITE_CONFIG,
    hasPackagesCache: false,
    hasMediaPostsCache: false,
    hasServicesCache: false,
    lastPackagesSyncAt: null,
    lastMediaPostsSyncAt: null,
    lastServicesSyncAt: null,
  };

  if (!canUseSessionStorage()) {
    return emptyState;
  }

  try {
    const rawValue = window.sessionStorage.getItem(PUBLIC_CONTENT_CACHE_KEY);
    if (!rawValue) {
      return emptyState;
    }

    const parsedValue = JSON.parse(rawValue);
    const packages = Array.isArray(parsedValue?.packages) ? parsedValue.packages : [];
    const mediaPosts = Array.isArray(parsedValue?.mediaPosts) ? parsedValue.mediaPosts : [];
    const services = Array.isArray(parsedValue?.services) ? parsedValue.services : [];
    const siteConfig = parsedValue?.siteConfig ? mergeSiteConfig(parsedValue.siteConfig) : DEFAULT_SITE_CONFIG;

    setRuntimeWhatsAppNumber(siteConfig.brand?.whatsappNumber);

    return {
      packages,
      mediaPosts,
      services,
      siteConfig,
      hasPackagesCache: Array.isArray(parsedValue?.packages),
      hasMediaPostsCache: Array.isArray(parsedValue?.mediaPosts),
      hasServicesCache: Array.isArray(parsedValue?.services),
      lastPackagesSyncAt: Number.isFinite(parsedValue?.lastPackagesSyncAt) ? parsedValue.lastPackagesSyncAt : null,
      lastMediaPostsSyncAt: Number.isFinite(parsedValue?.lastMediaPostsSyncAt) ? parsedValue.lastMediaPostsSyncAt : null,
      lastServicesSyncAt: Number.isFinite(parsedValue?.lastServicesSyncAt) ? parsedValue.lastServicesSyncAt : null,
    };
  } catch (error) {
    console.warn('Unable to read public content cache:', error);
    return emptyState;
  }
}

function writePublicContentCache(payload) {
  if (!canUseSessionStorage()) {
    return;
  }

  try {
    window.sessionStorage.setItem(PUBLIC_CONTENT_CACHE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn('Unable to persist public content cache:', error);
  }
}

function normalizePackagesResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.packages)) return data.packages;
  return [];
}

function normalizeServicesResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.services)) return data.services;
  return [];
}

function normalizeMediaPostsResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.mediaPosts)) return data.mediaPosts;
  return [];
}

export const PublicContentProvider = ({ children, enabled = true }) => {
  const initialCacheRef = useRef(readPublicContentCache());
  const [packages, setPackages] = useState(initialCacheRef.current.packages);
  const [mediaPosts, setMediaPosts] = useState(initialCacheRef.current.mediaPosts);
  const [services, setServices] = useState(initialCacheRef.current.services);
  const [siteConfig, setSiteConfig] = useState(initialCacheRef.current.siteConfig);
  const [hasPackagesCache, setHasPackagesCache] = useState(initialCacheRef.current.hasPackagesCache);
  const [hasMediaPostsCache, setHasMediaPostsCache] = useState(initialCacheRef.current.hasMediaPostsCache);
  const [hasServicesCache, setHasServicesCache] = useState(initialCacheRef.current.hasServicesCache);
  const [packagesLoading, setPackagesLoading] = useState(!initialCacheRef.current.hasPackagesCache);
  const [mediaPostsLoading, setMediaPostsLoading] = useState(!initialCacheRef.current.hasMediaPostsCache);
  const [servicesLoading, setServicesLoading] = useState(!initialCacheRef.current.hasServicesCache);
  const [packagesRefreshing, setPackagesRefreshing] = useState(false);
  const [mediaPostsRefreshing, setMediaPostsRefreshing] = useState(false);
  const [servicesRefreshing, setServicesRefreshing] = useState(false);
  const [packagesError, setPackagesError] = useState(null);
  const [mediaPostsError, setMediaPostsError] = useState(null);
  const [servicesError, setServicesError] = useState(null);
  const [lastPackagesSyncAt, setLastPackagesSyncAt] = useState(initialCacheRef.current.lastPackagesSyncAt);
  const [lastMediaPostsSyncAt, setLastMediaPostsSyncAt] = useState(initialCacheRef.current.lastMediaPostsSyncAt);
  const [lastServicesSyncAt, setLastServicesSyncAt] = useState(initialCacheRef.current.lastServicesSyncAt);
  const packagesRef = useRef(packages);
  const mediaPostsRef = useRef(mediaPosts);
  const servicesRef = useRef(services);
  const siteConfigRef = useRef(siteConfig);

  useEffect(() => { packagesRef.current = packages; }, [packages]);
  useEffect(() => { mediaPostsRef.current = mediaPosts; }, [mediaPosts]);
  useEffect(() => { servicesRef.current = services; }, [services]);
  useEffect(() => { siteConfigRef.current = siteConfig; }, [siteConfig]);

  useEffect(() => {
    writePublicContentCache({
      packages,
      mediaPosts,
      services,
      siteConfig,
      lastPackagesSyncAt,
      lastMediaPostsSyncAt,
      lastServicesSyncAt,
    });
  }, [packages, mediaPosts, services, siteConfig, lastPackagesSyncAt, lastMediaPostsSyncAt, lastServicesSyncAt]);

  const refreshPackages = useCallback(async () => {
    if (hasPackagesCache) {
      setPackagesRefreshing(true);
    } else {
      setPackagesLoading(true);
    }

    try {
      const response = await axios.get('/packages');
      const nextPackages = normalizePackagesResponse(response.data);
      setPackages(nextPackages);
      setHasPackagesCache(true);
      setPackagesError(null);
      setLastPackagesSyncAt(Date.now());
      return nextPackages;
    } catch (error) {
      console.error('Failed to refresh public packages:', error);
      setPackagesError('Package information could not be refreshed right now. Please try again shortly.');
      return packagesRef.current;
    } finally {
      setPackagesLoading(false);
      setPackagesRefreshing(false);
    }
  }, [hasPackagesCache]);

  const refreshMediaPosts = useCallback(async () => {
    if (hasMediaPostsCache) {
      setMediaPostsRefreshing(true);
    } else {
      setMediaPostsLoading(true);
    }

    try {
      const response = await axios.get('/media-posts');
      const nextMediaPosts = normalizeMediaPostsResponse(response.data);
      setMediaPosts(nextMediaPosts);
      setHasMediaPostsCache(true);
      setMediaPostsError(null);
      setLastMediaPostsSyncAt(Date.now());
      return nextMediaPosts;
    } catch (error) {
      console.error('Failed to refresh public media posts:', error);
      setMediaPostsError('Travel story updates could not be refreshed right now. Please try again shortly.');
      return mediaPostsRef.current;
    } finally {
      setMediaPostsLoading(false);
      setMediaPostsRefreshing(false);
    }
  }, [hasMediaPostsCache]);

  const refreshServices = useCallback(async () => {
    if (hasServicesCache) {
      setServicesRefreshing(true);
    } else {
      setServicesLoading(true);
    }

    try {
      const response = await axios.get('/services');
      const nextServices = normalizeServicesResponse(response.data);
      setServices(nextServices);
      setHasServicesCache(true);
      setServicesError(null);
      setLastServicesSyncAt(Date.now());
      return nextServices;
    } catch (error) {
      console.error('Failed to refresh public services:', error);
      setServicesError('Service information could not be refreshed right now. Please try again shortly.');
      return servicesRef.current;
    } finally {
      setServicesLoading(false);
      setServicesRefreshing(false);
    }
  }, [hasServicesCache]);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const response = await axios.get('/content/site-config');
      const merged = mergeSiteConfig(response.data);
      setSiteConfig(merged);
      setRuntimeWhatsAppNumber(merged.brand?.whatsappNumber);
      return merged;
    } catch (error) {
      return siteConfigRef.current;
    }
  }, []);

  const refreshAllPublicContent = useCallback(async () => {
    await Promise.allSettled([
      refreshPackages(),
      refreshMediaPosts(),
      refreshServices(),
      refreshSiteConfig(),
    ]);
  }, [refreshPackages, refreshMediaPosts, refreshServices, refreshSiteConfig]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    refreshAllPublicContent();

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      refreshAllPublicContent();
    }, REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        refreshAllPublicContent();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, refreshAllPublicContent]);

  const featuredPackages = useMemo(
    () => sortFeaturedPackages(packages),
    [packages]
  );

  const value = useMemo(() => ({
    packages,
    featuredPackages,
    mediaPosts,
    services,
    siteConfig,
    packagesLoading,
    mediaPostsLoading,
    servicesLoading,
    packagesRefreshing,
    mediaPostsRefreshing,
    servicesRefreshing,
    packagesError,
    mediaPostsError,
    servicesError,
    lastPackagesSyncAt,
    lastMediaPostsSyncAt,
    lastServicesSyncAt,
    refreshPackages,
    refreshMediaPosts,
    refreshServices,
    refreshSiteConfig,
    refreshAllPublicContent,
  }), [
    packages,
    featuredPackages,
    mediaPosts,
    services,
    siteConfig,
    packagesLoading,
    mediaPostsLoading,
    servicesLoading,
    packagesRefreshing,
    mediaPostsRefreshing,
    servicesRefreshing,
    packagesError,
    mediaPostsError,
    servicesError,
    lastPackagesSyncAt,
    lastMediaPostsSyncAt,
    lastServicesSyncAt,
    refreshPackages,
    refreshMediaPosts,
    refreshServices,
    refreshSiteConfig,
    refreshAllPublicContent,
  ]);

  return (
    <PublicContentContext.Provider value={value}>
      {children}
    </PublicContentContext.Provider>
  );
};

export function usePublicContent() {
  const context = useContext(PublicContentContext);

  if (!context) {
    throw new Error('usePublicContent must be used within a PublicContentProvider.');
  }

  return context;
}
