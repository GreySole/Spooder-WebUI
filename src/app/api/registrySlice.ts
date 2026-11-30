import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export interface RegistrySource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  official: boolean;
  // Whether a GitHub token is on file for a private registry. The token itself never reaches
  // the browser.
  hasToken?: boolean;
  fetchedAt?: string | null;
  entryCount?: number;
  error?: string | null;
}

export interface CatalogEntry {
  id: string;
  kind: 'module' | 'plugin';
  name: string;
  summary: string;
  author: string;
  license: string;
  tags?: string[];
  icon?: string;
  homepage?: string;
  spooder: string;
  track: 'pinned' | 'latest';
  source: { id: string; name: string };
  compatible: boolean;
  installed: boolean;
  // The folder name a plugin installs under (its id without the owner). Same as id for modules.
  localName: string;
  // What an installed plugin declares it needs from connected services.
  permissions?: { [provider: string]: { scope: string; account: string; reason: string }[] };
  // 'owner/repo' of a different plugin already using this entry's name, or null.
  conflict?: string | null;
  webuiInstalled?: boolean;
  webuiVersion?: string | null;
  // Last known answer on whether the installed backend has a newer release (modules only).
  update?: {
    installedVersion: string | null;
    available: string | null;
    blocked: { version: string; requires: string } | null;
  } | null;
  // A git checkout, updated with git rather than from here.
  development?: boolean;
}

export type RestartVia = 'app' | 'supervisor' | 'manual';

export interface InstallResponse {
  status: string;
  name?: string;
  version?: string | null;
  pluginName?: string;
  restartRequired?: boolean;
  restartVia?: RestartVia;
}

export interface CatalogResponse {
  spooderVersion: string;
  sources: RegistrySource[];
  duplicates: { id: string; usedFrom: string; alsoIn: string[] }[];
  entries: CatalogEntry[];
}

export interface UpdateCheckResponse {
  webuiUpdated: string[];
  // Releases left alone because they need a newer Spooder than this one.
  blocked: { name: string; version: string; requires: string }[];
  moduleUpdates: { name: string; version: string }[];
  pluginsOutdated: string[];
}

export const registryApi = createApi({
  reducerPath: 'registryApi',
  baseQuery: fetchBaseQuery({ baseUrl: window.location.origin + '/registry' }),
  // Adding or disabling a registry changes which entries exist, so both invalidate the
  // catalogue rather than leaving the list showing something that is no longer configured.
  tagTypes: ['Catalog'],
  endpoints: (builder) => ({
    getCatalog: builder.query<CatalogResponse, void>({
      query: () => '/catalog',
      providesTags: ['Catalog'],
    }),
    refreshCatalog: builder.mutation<CatalogResponse, void>({
      query: () => ({ url: '/refresh', method: 'post' }),
      invalidatesTags: ['Catalog'],
    }),
    checkForUpdates: builder.mutation<UpdateCheckResponse, void>({
      query: () => ({ url: '/check-updates', method: 'post' }),
      invalidatesTags: ['Catalog'],
    }),
    addSource: builder.mutation<{ status: string }, { url: string; name?: string; token?: string }>({
      query: (body) => ({ url: '/sources', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    removeSource: builder.mutation<{ status: string }, { id: string }>({
      query: (body) => ({ url: '/sources/remove', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    setSourceToken: builder.mutation<{ status: string }, { id: string; token: string | null }>({
      query: (body) => ({ url: '/sources/token', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    setSourceEnabled: builder.mutation<{ status: string }, { id: string; enabled: boolean }>({
      query: (body) => ({ url: '/sources/enabled', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    // Install by id: the backend resolves which repo, which version and which hash, so the
    // browser never names an artifact to download.
    installEntry: builder.mutation<InstallResponse, { id: string }>({
      query: (body) => ({ url: '/install', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    uninstallEntry: builder.mutation<InstallResponse, { id: string }>({
      query: (body) => ({ url: '/uninstall', method: 'post', body }),
      invalidatesTags: ['Catalog'],
    }),
    // Asked for separately from the install so the page can show what happened before the
    // process goes away.
    restartSpooder: builder.mutation<{ restarting: boolean; via: RestartVia }, { reason: string }>({
      query: (body) => ({ url: '/restart', method: 'post', body }),
    }),
  }),
});

export const {
  useGetCatalogQuery,
  useRefreshCatalogMutation,
  useCheckForUpdatesMutation,
  useAddSourceMutation,
  useRemoveSourceMutation,
  useSetSourceEnabledMutation,
  useSetSourceTokenMutation,
  useInstallEntryMutation,
  useUninstallEntryMutation,
  useRestartSpooderMutation,
} = registryApi;
