/**
 * LeetCode Parser
 * Handles leetcode.com and leetcode.cn URLs
 */

import { slugToTitle } from './utils.js';

const patterns = {
    // Standard problem URL: leetcode.com/problems/two-sum/
    standard: /^https?:\/\/(www\.)?(leetcode\.com|leetcode\.cn)\/problems\/([a-z0-9-]+)/i,
    // Contest problem URL: leetcode.com/contest/weekly-contest-100/problems/problem-name/
    contest: /^https?:\/\/(www\.)?(leetcode\.com|leetcode\.cn)\/contest\/([a-z0-9-]+)\/problems\/([a-z0-9-]+)/i,
    // Study plan: leetcode.com/studyplan/problem-name/
    studyPlan: /^https?:\/\/(www\.)?(leetcode\.com|leetcode\.cn)\/studyplan\/[^\/]+\/([a-z0-9-]+)/i,
};

/**
 * Parse LeetCode URL
 * @param {string} url - URL to parse
 * @returns {Object|null} - Parsed metadata or null
 */
function parse(url) {
    // Try contest URL first (more specific)
    const contestMatch = url.match(patterns.contest);
    if (contestMatch) {
        const contestName = contestMatch[3];
        const slug = contestMatch[4];
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: slugToTitle(contestName),
            problemId: slug,
        };
    }

    // Standard problem URL
    const standardMatch = url.match(patterns.standard);
    if (standardMatch) {
        const slug = standardMatch[3];
        // Try to extract problem number from slug (e.g., "1-two-sum" -> 1)
        const numberMatch = slug.match(/^(\d+)-/);
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: numberMatch ? parseInt(numberMatch[1]) : null,
            contestName: null,
            problemId: slug,
        };
    }

    // Study plan URL
    const studyMatch = url.match(patterns.studyPlan);
    if (studyMatch) {
        const slug = studyMatch[3];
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
 * Check if URL matches LeetCode patterns
 * @param {string} url - URL to check
 * @returns {boolean}
 */
function matches(url) {
    return Object.values(patterns).some(pattern => pattern.test(url));
}

export default {
    name: 'LeetCode',
    patterns,
    parse,
    matches,
};
