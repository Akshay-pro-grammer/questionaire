/**
 * URL Parser Unit Tests
 * Tests for all platform parsers
 * Run with: node tests/parsers.test.js
 */

// Import parsers
import { parseUrl, isValidUrl } from '../services/parsers/index.js';
import leetcodeParser from '../services/parsers/leetcode.js';
import codeforcesParser from '../services/parsers/codeforces.js';
import codechefParser from '../services/parsers/codechef.js';
import hackerrankParser from '../services/parsers/hackerrank.js';
import geeksforgeeksParser from '../services/parsers/geeksforgeeks.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
        console.log(`  ✓ ${name}`);
    } catch (error) {
        failed++;
        console.log(`  ✕ ${name}`);
        console.log(`    Error: ${error.message}`);
    }
}

function assertEqual(actual, expected, message = '') {
    if (actual !== expected) {
        throw new Error(`Expected "${expected}" but got "${actual}" ${message}`);
    }
}

// ==========================================
// LeetCode Parser Tests
// ==========================================
console.log('\n📝 LeetCode Parser Tests:');

test('should parse standard problem URL', () => {
    const result = leetcodeParser.parse('https://leetcode.com/problems/two-sum/');
    assertEqual(result.title, 'Two Sum');
    assertEqual(result.problemId, 'two-sum');
});

test('should parse cn.leetcode.com URL', () => {
    const result = leetcodeParser.parse('https://leetcode.cn/problems/add-two-numbers/');
    assertEqual(result.title, 'Add Two Numbers');
});

test('should parse contest problem URL', () => {
    const result = leetcodeParser.parse('https://leetcode.com/contest/weekly-contest-100/problems/binary-gap/');
    assertEqual(result.title, 'Binary Gap');
    assertEqual(result.contestName, 'Weekly Contest 100');
});

test('should handle www prefix', () => {
    const result = leetcodeParser.parse('https://www.leetcode.com/problems/reverse-linked-list/');
    assertEqual(result.title, 'Reverse Linked List');
});

test('should return null for invalid URL', () => {
    const result = leetcodeParser.parse('https://google.com');
    assertEqual(result, null);
});

// ==========================================
// Codeforces Parser Tests
// ==========================================
console.log('\n📝 Codeforces Parser Tests:');

test('should parse problemset URL', () => {
    const result = codeforcesParser.parse('https://codeforces.com/problemset/problem/1/A');
    assertEqual(result.title, 'Problem 1A');
    assertEqual(result.problemNumber, 1);
});

test('should parse contest URL', () => {
    const result = codeforcesParser.parse('https://codeforces.com/contest/1234/problem/B');
    assertEqual(result.title, 'Problem 1234B');
    assertEqual(result.contestName, 'Contest 1234');
});

test('should parse gym URL', () => {
    const result = codeforcesParser.parse('https://codeforces.com/gym/102001/problem/A');
    assertEqual(result.title, 'Gym 102001A');
});

// ==========================================
// CodeChef Parser Tests
// ==========================================
console.log('\n📝 CodeChef Parser Tests:');

test('should parse practice problem URL', () => {
    const result = codechefParser.parse('https://www.codechef.com/problems/TEST');
    assertEqual(result.title, 'TEST');
    assertEqual(result.problemId, 'TEST');
});

test('should parse contest problem URL', () => {
    const result = codechefParser.parse('https://www.codechef.com/LTIME99/problems/CHFGCD');
    assertEqual(result.title, 'CHFGCD');
    assertEqual(result.contestName, 'LTIME99');
});

// ==========================================
// HackerRank Parser Tests
// ==========================================
console.log('\n📝 HackerRank Parser Tests:');

test('should parse challenge URL', () => {
    const result = hackerrankParser.parse('https://www.hackerrank.com/challenges/solve-me-first/problem');
    assertEqual(result.title, 'Solve Me First');
});

test('should parse contest challenge URL', () => {
    const result = hackerrankParser.parse('https://www.hackerrank.com/contests/world-code-sprint/challenges/counting-valleys');
    assertEqual(result.title, 'Counting Valleys');
    assertEqual(result.contestName, 'World Code Sprint');
});

// ==========================================
// GeeksForGeeks Parser Tests
// ==========================================
console.log('\n📝 GeeksForGeeks Parser Tests:');

test('should parse practice URL', () => {
    const result = geeksforgeeksParser.parse('https://practice.geeksforgeeks.org/problems/reverse-a-linked-list/1');
    assertEqual(result.title, 'Reverse A Linked List');
});

test('should parse new format URL', () => {
    const result = geeksforgeeksParser.parse('https://www.geeksforgeeks.org/problems/sort-an-array-of-0s-1s-and-2s/1');
    assertEqual(result.title, 'Sort An Array Of 0s 1s And 2s');
});

// ==========================================
// Integration Tests - parseUrl
// ==========================================
console.log('\n📝 Integration Tests (parseUrl):');

test('should detect LeetCode URLs', () => {
    const result = parseUrl('https://leetcode.com/problems/two-sum/');
    assertEqual(result.platform, 'LeetCode');
});

test('should detect Codeforces URLs', () => {
    const result = parseUrl('https://codeforces.com/problemset/problem/1/A');
    assertEqual(result.platform, 'Codeforces');
});

test('should detect CodeChef URLs', () => {
    const result = parseUrl('https://www.codechef.com/problems/TEST');
    assertEqual(result.platform, 'CodeChef');
});

test('should detect HackerRank URLs', () => {
    const result = parseUrl('https://www.hackerrank.com/challenges/solve-me-first');
    assertEqual(result.platform, 'HackerRank');
});

test('should detect GeeksForGeeks URLs', () => {
    const result = parseUrl('https://practice.geeksforgeeks.org/problems/reverse-a-linked-list/1');
    assertEqual(result.platform, 'GeeksForGeeks');
});

test('should return null for unknown URLs', () => {
    const result = parseUrl('https://example.com/unknown');
    assertEqual(result, null);
});

// ==========================================
// URL Validation Tests
// ==========================================
console.log('\n📝 URL Validation Tests:');

test('should return true for valid URLs', () => {
    assertEqual(isValidUrl('https://leetcode.com'), true);
    assertEqual(isValidUrl('http://example.com'), true);
});

test('should return false for invalid URLs', () => {
    assertEqual(isValidUrl('not-a-url'), false);
    assertEqual(isValidUrl(''), false);
});

// Summary
console.log('\n========================================');
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log('========================================\n');

process.exit(failed > 0 ? 1 : 0);
