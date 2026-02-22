/**
 * Parser Factory - Pluggable Platform Parser System
 * Allows easy registration of new platform parsers
 */

import { slugToTitle, isValidUrl } from './utils.js';
import leetcodeParser from './leetcode.js';
import codeforcesParser from './codeforces.js';
import codechefParser from './codechef.js';
import hackerrankParser from './hackerrank.js';
import geeksforgeeksParser from './geeksforgeeks.js';

// Registry of all available parsers
const parsers = new Map();

/**
 * Register a parser for a platform
 * @param {Object} parser - Parser object with name, patterns, and parse function
 */
export function registerParser(parser) {
    if (!parser.name || !parser.parse) {
        throw new Error('Parser must have name and parse function');
    }
    parsers.set(parser.name.toLowerCase(), parser);
}

/**
 * Get a specific parser by platform name
 * @param {string} platform - Platform name
 * @returns {Object|null} - Parser or null
 */
export function getParser(platform) {
    return parsers.get(platform.toLowerCase()) || null;
}

/**
 * Get all registered parsers
 * @returns {Array} - Array of parser objects
 */
export function getAllParsers() {
    return Array.from(parsers.values());
}

/**
 * Parse a URL and extract metadata using all registered parsers
 * @param {string} url - The problem URL
 * @returns {Object|null} - Extracted metadata or null if no parser matched
 */
export function parseUrl(url) {
    if (!url || typeof url !== 'string') {
        return null;
    }

    const trimmedUrl = url.trim();

    // Try each parser in order
    for (const parser of parsers.values()) {
        const result = parser.parse(trimmedUrl);
        if (result) {
            return {
                ...result,
                url: trimmedUrl,
                platform: parser.name,
            };
        }
    }

    return null;
}

// Re-export utilities
export { slugToTitle, isValidUrl };

// Register all built-in parsers
registerParser(leetcodeParser);
registerParser(codeforcesParser);
registerParser(codechefParser);
registerParser(hackerrankParser);
registerParser(geeksforgeeksParser);

export default {
    parseUrl,
    isValidUrl,
    registerParser,
    getParser,
    getAllParsers,
    slugToTitle,
};
