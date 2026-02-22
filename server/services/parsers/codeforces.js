/**
 * Codeforces Parser
 * Handles codeforces.com problemset, contest, and gym URLs
 */

const patterns = {
    // Problemset: codeforces.com/problemset/problem/1/A
    problemset: /^https?:\/\/(www\.)?codeforces\.com\/problemset\/problem\/(\d+)\/([A-Z]\d?)/i,
    // Contest problem: codeforces.com/contest/1/problem/A
    contest: /^https?:\/\/(www\.)?codeforces\.com\/contest\/(\d+)\/problem\/([A-Z]\d?)/i,
    // Gym problem: codeforces.com/gym/12345/problem/A
    gym: /^https?:\/\/(www\.)?codeforces\.com\/gym\/(\d+)\/problem\/([A-Z]\d?)/i,
    // Group contest: codeforces.com/group/xxx/contest/12345/problem/A
    group: /^https?:\/\/(www\.)?codeforces\.com\/group\/[^\/]+\/contest\/(\d+)\/problem\/([A-Z]\d?)/i,
};

/**
 * Parse Codeforces URL
 * @param {string} url - URL to parse
 * @returns {Object|null} - Parsed metadata or null
 */
function parse(url) {
    // Problemset URL
    const problemsetMatch = url.match(patterns.problemset);
    if (problemsetMatch) {
        const contestId = problemsetMatch[2];
        const problemId = problemsetMatch[3];
        return {
            title: `Problem ${contestId}${problemId}`,
            difficulty: null,
            problemNumber: parseInt(contestId),
            contestName: `Round ${contestId}`,
            problemId: `${contestId}${problemId}`,
        };
    }

    // Contest URL
    const contestMatch = url.match(patterns.contest);
    if (contestMatch) {
        const contestId = contestMatch[2];
        const problemId = contestMatch[3];
        return {
            title: `Problem ${contestId}${problemId}`,
            difficulty: null,
            problemNumber: parseInt(contestId),
            contestName: `Contest ${contestId}`,
            problemId: `${contestId}${problemId}`,
        };
    }

    // Gym URL
    const gymMatch = url.match(patterns.gym);
    if (gymMatch) {
        const gymId = gymMatch[2];
        const problemId = gymMatch[3];
        return {
            title: `Gym ${gymId}${problemId}`,
            difficulty: null,
            problemNumber: parseInt(gymId),
            contestName: `Gym ${gymId}`,
            problemId: `${gymId}${problemId}`,
        };
    }

    // Group contest URL
    const groupMatch = url.match(patterns.group);
    if (groupMatch) {
        const contestId = groupMatch[2];
        const problemId = groupMatch[3];
        return {
            title: `Group Contest ${contestId}${problemId}`,
            difficulty: null,
            problemNumber: parseInt(contestId),
            contestName: `Group Contest ${contestId}`,
            problemId: `${contestId}${problemId}`,
        };
    }

    return null;
}

/**
 * Check if URL matches Codeforces patterns
 * @param {string} url - URL to check
 * @returns {boolean}
 */
function matches(url) {
    return Object.values(patterns).some(pattern => pattern.test(url));
}

export default {
    name: 'Codeforces',
    patterns,
    parse,
    matches,
};
