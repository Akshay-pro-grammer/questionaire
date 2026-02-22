/**
 * Parser Utilities
 * Shared helper functions for all parsers
 */

/**
 * Convert slug to title case
 * @param {string} slug - URL slug (e.g., "two-sum")
 * @returns {string} - Title case (e.g., "Two Sum")
 */
export function slugToTitle(slug) {
    if (!slug) return '';
    return slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Validate URL format
 * @param {string} url - URL to validate
 * @returns {boolean} - True if valid URL
 */
export function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}
