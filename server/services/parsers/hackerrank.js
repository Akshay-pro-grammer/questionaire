/**
 * HackerRank Parser
 * Handles hackerrank.com challenges, domains, and contests
 */

import { slugToTitle } from './utils.js';

const patterns = {
    // Challenge: hackerrank.com/challenges/challenge-name/problem
    challenge: /^https?:\/\/(www\.)?hackerrank\.com\/challenges\/([a-z0-9-]+)/i,
    // Domain problem: hackerrank.com/domains/algorithms?filters[subdomains][]=warmup
    domain: /^https?:\/\/(www\.)?hackerrank\.com\/domains\/([a-z0-9-]+)/i,
    // Contest problem: hackerrank.com/contests/contest-name/challenges/problem-name
    contest: /^https?:\/\/(www\.)?hackerrank\.com\/contests\/([a-z0-9-]+)\/challenges\/([a-z0-9-]+)/i,
};

/**
 * Parse HackerRank URL
 * @param {string} url - URL to parse
 * @returns {Object|null} - Parsed metadata or null
 */
function parse(url) {
    // Contest challenge URL (check first as it's more specific)
    const contestMatch = url.match(patterns.contest);
    if (contestMatch) {
        const contestName = contestMatch[2];
        const slug = contestMatch[3];
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: slugToTitle(contestName),
            problemId: slug,
        };
    }

    // Standard challenge URL
    const challengeMatch = url.match(patterns.challenge);
    if (challengeMatch) {
        const slug = challengeMatch[2];
        return {
            title: slugToTitle(slug),
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: slug,
        };
    }

    // Domain URL (less specific, typically not a single problem)
    const domainMatch = url.match(patterns.domain);
    if (domainMatch) {
        const domain = domainMatch[2];
        return {
            title: slugToTitle(domain),
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: domain,
        };
    }

    return null;
}

/**
 * Check if URL matches HackerRank patterns
 * @param {string} url - URL to check
 * @returns {boolean}
 */
function matches(url) {
    return Object.values(patterns).some(pattern => pattern.test(url));
}

export default {
    name: 'HackerRank',
    patterns,
    parse,
    matches,
};
