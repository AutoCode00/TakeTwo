import { href } from '../ui.js';

const PAGES = {
  privacy: ['Privacy', `
    <p>Take Two has no accounts, cookies or analytics of its own.</p>
    <h2>What is public</h2><p>Your takes, votes and reports are transactions on BOT Chain. They show your wallet address, anyone can read them, and nobody can delete them, including us. The curator can hide a take from this site, but it stays on the chain.</p>
    <h2>What the AI sees</h2><p>When you ask for a comeback, your text and topic go to our server and then to Anthropic’s Claude, which checks it and writes both sides. Your IP address is used briefly to limit how many requests one person can send. We don’t send your wallet address.</p>
    <h2>Results before you vote</h2><p>The site hides early results so they don’t sway you. They are still readable on the chain by anyone who looks.</p>`],
  terms: ['Terms', `
    <p>Take Two is for friendly arguments. By posting, you agree to follow the rules: fun topics only, and nothing about politics, religion, real people or groups of people.</p>
    <h2>Votes and posts are final</h2><p>Transactions on BOT Chain can’t be undone. You pay the network’s gas fee in BOT. Take Two charges nothing and has no token or rewards.</p>
    <h2>AI-written text</h2><p>Comebacks are written by AI for fun. They can be wrong, and they aren’t advice.</p>
    <h2>Moderation</h2><p>The curator can hide any take that breaks the rules. The service comes as is, with no guarantee that it will always be available.</p>`],
  missing: ['Nobody’s arguing here', `<p>This page doesn’t exist.</p><p><a class="btn primary" href="${href('/app')}" data-link>Go to the feed</a></p>`],
};
export const name = 'legal';
export const title = ({ page }) => `${PAGES[page][0]} · Take Two`;
export const html = ({ page }) => `<h1>${PAGES[page][0]}</h1>${PAGES[page][1]}`;
export const mount = () => {};
