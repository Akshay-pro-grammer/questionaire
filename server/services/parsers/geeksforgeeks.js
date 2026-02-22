/**
 * GeeksForGeeks Parser
 * Handles practice.geeksforgeeks.org and geeksforgeeks.org URLs
 */

import { slugToTitle } from './utils.js';

const patterns = {
    // Practice problem: practice.geeksforgeeks.org/problems/problem-name/1
    practice: /^https?:\/\/practice\.geeksforgeeks\.org\/problems\/([a-z0-9-]+)/i,
    // New practice URL format: geeksforgeeks.org/problems/problem-name/1
    newPractice: /^https?:\/\/(www\.)?geeksforgeeks\.org\/problems\/([a-z0-9-]+)/i,
    // Article/Editorial: geeksforgeeks.org/problem-name/
    article: /^https?:\/\/(www\.)?geeksforgeeks\.org\/([a-z0-9-]+)\/?$/i,
};

// Known difficulty mappings from GFG (common patterns)
const difficultyPatterns = {
    'basic': 'Easy',
    'easy': 'Easy',
    'school': 'Easy',
    'medium': 'Medium',
    'hard': 'Hard',
};

/**
 * Parse GeeksForGeeks URL
 * @param {string} url - URL to parse
 * @returns {Object|null} - Parsed metadata or null
 */
function parse(url) {
    // Practice problem URL
    const practiceMatch = url.match(patterns.practice);
    if (practiceMatch) {
        const slug = practiceMatch[1];
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: slug,
        };
    }

    // New practice URL format
    const newPracticeMatch = url.match(patterns.newPractice);
    if (newPracticeMatch) {
        const slug = newPracticeMatch[2];
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: slug,
        };
    }

    // Article URL (less reliable as problem page)
    const articleMatch = url.match(patterns.article);
    if (articleMatch) {
        const slug = articleMatch[2];
        // Skip common non-problem pages
        const skipSlugs = ['about', 'contact', 'privacy-policy', 'terms-of-use', 'careers'];
        if (skipSlugs.includes(slug.toLowerCase())) {
            return null;
        }
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: slug,
        };
    }

    return null;
}

/**
 * Check if URL matches GeeksForGeeks patterns
 * @param {string} url - URL to check
 * @returns {boolean}
 */
function matches(url) {
    return Object.values(patterns).some(pattern => pattern.test(url));
}

export default {
    name: 'GeeksForGeeks',
    patterns,
    parse,
    matches,
};
