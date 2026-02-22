const API_BASE = '/api';

/**
 * Generic fetch wrapper with error handling
 */
async function fetchAPI(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        ...options,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'An error occurred' }));
        throw new Error(error.error || 'An error occurred');
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// Playlist API
export const playlistAPI = {
    getAll: () => fetchAPI('/playlists'),

    getOne: (id) => fetchAPI(`/playlists/${id}`),

    create: (name) => fetchAPI('/playlists', {
        method: 'POST',
        body: JSON.stringify({ name }),
    }),

    rename: (id, name) => fetchAPI(`/playlists/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
    }),

    delete: (id) => fetchAPI(`/playlists/${id}`, {
        method: 'DELETE',
    }),
};

// Problem API
export const problemAPI = {
    getByPlaylist: (playlistId, params = {}) => {
        const query = new URLSearchParams();
        if (params.platform) query.set('platform', params.platform);
        if (params.difficulty) query.set('difficulty', params.difficulty);
        if (params.completed !== undefined) query.set('completed', params.completed);
        if (params.search) query.set('search', params.search);
        if (params.tag) query.set('tag', params.tag);
        if (params.sort) query.set('sort', params.sort);

        const queryStr = query.toString();
        return fetchAPI(`/playlists/${playlistId}/problems${queryStr ? '?' + queryStr : ''}`);
    },

    add: (playlistId, data) => fetchAPI(`/playlists/${playlistId}/problems`, {
        method: 'POST',
        body: JSON.stringify(data),
    }),

    addBatch: (playlistId, urls, difficulty) => fetchAPI(`/playlists/${playlistId}/problems/batch`, {
        method: 'POST',
        body: JSON.stringify({ urls, difficulty }),
    }),

    toggleComplete: (id) => fetchAPI(`/problems/${id}/complete`, {
        method: 'PATCH',
    }),

    update: (id, data) => fetchAPI(`/problems/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    }),

    updateNotes: (id, notes) => fetchAPI(`/problems/${id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
    }),

    delete: (id) => fetchAPI(`/problems/${id}`, {
        method: 'DELETE',
    }),

    parseUrl: (url) => fetchAPI('/parse-url', {
        method: 'POST',
        body: JSON.stringify({ url }),
    }),
};

// Analytics API
export const analyticsAPI = {
    getDashboard: () => fetchAPI('/analytics/dashboard'),

    getWeekly: (weeks = 4) => fetchAPI(`/analytics/weekly?weeks=${weeks}`),

    getPlaylistStats: (playlistId) => fetchAPI(`/analytics/playlist/${playlistId}`),
};

// Tags API
export const tagsAPI = {
    getAll: () => fetchAPI('/tags'),

    create: (name, color) => fetchAPI('/tags', {
        method: 'POST',
        body: JSON.stringify({ name, color }),
    }),

    update: (id, data) => fetchAPI(`/tags/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),

    delete: (id) => fetchAPI(`/tags/${id}`, {
        method: 'DELETE',
    }),

    getProblemTags: (problemId) => fetchAPI(`/tags/problems/${problemId}`),

    addToProblem: (problemId, tagIds) => fetchAPI(`/tags/problems/${problemId}`, {
        method: 'POST',
        body: JSON.stringify({ tagIds }),
    }),

    removeFromProblem: (problemId, tagId) => fetchAPI(`/tags/problems/${problemId}/tags/${tagId}`, {
        method: 'DELETE',
    }),
};

// Topics API
export const topicsAPI = {
    create: (playlistId, name) => fetchAPI('/topics', {
        method: 'POST',
        body: JSON.stringify({ playlist_id: playlistId, name }),
    }),

    rename: (id, name) => fetchAPI(`/topics/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
    }),

    delete: (id) => fetchAPI(`/topics/${id}`, {
        method: 'DELETE',
    }),
};

// Settings API
export const settingsAPI = {
    get: () => fetchAPI('/settings'),

    update: (data) => fetchAPI('/settings', {
        method: 'PUT',
        body: JSON.stringify(data),
    }),

    getLeetCodeProfile: () => fetchAPI('/settings/leetcode-profile'),

    getDailyProgress: (days = 30) => fetchAPI(`/settings/daily-progress?days=${days}`),
};

// Import/Export API
export const importExportAPI = {
    importText: (playlistId, text, difficulty) => fetchAPI('/import/text', {
        method: 'POST',
        body: JSON.stringify({ playlistId, text, difficulty }),
    }),

    importCSV: (playlistId, csv, hasHeader = true) => fetchAPI('/import/csv', {
        method: 'POST',
        body: JSON.stringify({ playlistId, csv, hasHeader }),
    }),

    exportBackup: () => fetchAPI('/export/backup'),

    importBackup: (backup, mergeMode = 'skip') => fetchAPI('/import/backup', {
        method: 'POST',
        body: JSON.stringify({ backup, mergeMode }),
    }),
};
