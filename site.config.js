/* Choose the résumé PDF, place it in assets/, then set resumeUrl below. */
window.PERSONAL_SITE = Object.freeze({
  resumeUrl: 'assets/george-mishchenko-resume.pdf?v=20261116',
  resumeFilename: 'George-Mishchenko-Product-Leadership-Resume.pdf',
  challengeDifficulty: 'flow',
  challengeVersion: 3,
  // Add another entry here to publish another personal project.
  projects: Object.freeze([
    Object.freeze({name:'FRED Economic Data',url:'https://fred.mishchenko.us',category:'DATA & ECONOMICS',description:'AI-enhanced FRED exploration with natural-language search and interactive, AI-annotated graphs.'}),
    Object.freeze({name:'PM Harness',url:'https://pm-harness-promo.vercel.app/',category:'PRODUCT MANAGEMENT',description:'An open-source toolkit for grounding product decisions in evidence. Explore the evidence gate demo and four product playbooks.'})
  ]),
  social: Object.freeze({x:'https://x.com/mintmrlion',instagram:'https://www.instagram.com/mintmrlion/',telegram:'https://t.me/mintmrlion'})
});
