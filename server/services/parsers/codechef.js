/**
 * CodeChef Parser
 * Handles codechef.com practice and contest problems
 */

const patterns = {
    // Practice problem: codechef.com/problems/PROBLEMCODE
    practice: /^https?:\/\/(www\.)?codechef\.com\/problems\/([A-Z0-9_]+)/i,
    // Contest problem: codechef.com/CONTESTCODE/problems/PROBLEMCODE
    contest: /^https?:\/\/(www\.)?codechef\.com\/([A-Z0-9]+)\/problems\/([A-Z0-9_]+)/i,
    // Submit page: codechef.com/submit/PROBLEMCODE
    submit: /^https?:\/\/(www\.)?codechef\.com\/submit\/([A-Z0-9_]+)/i,
};

/**
 * Parse CodeChef URL
 * @param {string} url - URL to parse
 * @returns {Object|null} - Parsed metadata or null
 */
function parse(url) {
    // Contest problem URL (check first as it's more specific)
    const contestMatch = url.match(patterns.contest);
    if (contestMatch) {
        const contestCode = contestMatch[2];
        const problemCode = contestMatch[3];
        // Skip if it matches known non-contest paths
        if (['problems', 'submit', 'status', 'users'].includes(contestCode.toLowerCase())) {
            return null;
        }
        return {
            title: problemCode,
            difficulty: null,
            problemNumber: null,
            contestName: contestCode,
            problemId: problemCode,
        };
    }

    // Practice problem URL
    const practiceMatch = url.match(patterns.practice);
    if (practiceMatch) {
        const problemCode = practiceMatch[2];
        return {
            title: problemCode,
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: problemCode,
        };
    }

    // Submit page URL
    const submitMatch = url.match(patterns.submit);
    if (submitMatch) {
        const problemCode = submitMatch[2];
        return {
            title: problemCode,
            difficulty: null,
            problemNumber: null,
            contestName: null,
            problemId: problemCode,
        };
    }

    return null;
}

/**
 * Check if URL matches CodeChef patterns
 * @param {string} url - URL to check
 * @returns {boolean}
 */
function matches(url) {
    return Object.values(patterns).some(pattern => pattern.test(url));
}

export default {
    name: 'CodeChef',
    patterns,
    parse,
    matches,
};
