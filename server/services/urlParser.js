/**
 * URL Parser Service
 * Extracts metadata from coding problem URLs (primarily LeetCode)
 */

// Patterns for different platforms
const patterns = {
    leetcode: /^https?:\/\/(www\.)?leetcode\.(com|cn)\/problems\/([a-z0-9-]+)/i,
    hackerrank: /^https?:\/\/(www\.)?hackerrank\.com\/challenges\/([a-z0-9-]+)/i,
    codeforces: /^https?:\/\/(www\.)?codeforces\.com\/problemset\/problem\/(\d+)\/([A-Z])/i,
    codechef: /^https?:\/\/(www\.)?codechef\.com\/problems\/([A-Z0-9]+)/i,
};

/**
 * Convert slug to title case
 * e.g., "two-sum" -> "Two Sum"
 */
function slugToTitle(slug) {
    return slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Parse a problem URL and extract metadata
 * @param {string} url - The problem URL
 * @returns {object} - Extracted metadata
 */
export function parseUrl(url) {
    const trimmedUrl = url.trim();

    // LeetCode
    const leetcodeMatch = trimmedUrl.match(patterns.leetcode);
    if (leetcodeMatch) {
        const slug = leetcodeMatch[3];
        return {
            url: trimmedUrl,
            title: slugToTitle(slug),
            platform: 'LeetCode',
            difficulty: null, // Will be set manually or via API
            problemNumber: null,
        };
    }

    // HackerRank
    const hackerrankMatch = trimmedUrl.match(patterns.hackerrank);
    if (hackerrankMatch) {
        const slug = hackerrankMatch[2];
        return {
            url: trimmedUrl,
            title: slugToTitle(slug),
            platform: 'HackerRank',
            difficulty: null,
            problemNumber: null,
        };
    }

    // Codeforces
    const codeforcesMatch = trimmedUrl.match(patterns.codeforces);
    if (codeforcesMatch) {
        const contestId = codeforcesMatch[2];
        const problemId = codeforcesMatch[3];
        return {
            url: trimmedUrl,
            title: `Problem ${contestId}${problemId}`,
            platform: 'Codeforces',
            difficulty: null,
            problemNumber: parseInt(contestId),
        };
    }

    // CodeChef
    const codechefMatch = trimmedUrl.match(patterns.codechef);
    if (codechefMatch) {
        const problemCode = codechefMatch[2];
        return {
            url: trimmedUrl,
            title: problemCode,
            platform: 'CodeChef',
            difficulty: null,
            problemNumber: null,
        };
    }

    // Unknown platform - return null to trigger manual fallback
    return null;
}

/**
 * Validate URL format
 */
export function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}
