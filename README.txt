ALAS CHAT - Artificial Legal Advisor System (Cybercrime Situation Advisor)

Overview
ALAS Chat is a rule-based web expert system prototype for Philippine cybercrime scenarios.
It uses a chat interface where users describe what happened, confirm the summary, answer structured yes/no legal questions, and receive law-linked guidance.

Important Disclaimer
This system is for academic purposes only.
This is not legal advice.
For real incidents, consult a licensed attorney and report to proper authorities.

Covered Legal Categories (Knowledge Base)
1. Hacking and data interference
   - RA 10175 Section 4(a), Section 4(c)
2. Estafa or online scam
   - Revised Penal Code Article 315
3. Voyeurism or revenge porn
   - RA 9995
4. Online harassment or cyberbullying
   - RA 11313
5. Investment scam
   - RA 10175 Section 4(b)(2) + Securities Regulation Code anti-fraud provisions

How the Chat Flow Works
1. Professional greeting
   - ALAS greets the user and asks them to narrate what happened.
2. Incident narration
   - User provides a free-text description.
3. Confirmation step
   - ALAS echoes the narrative, gets the keypoints in the narrative, and asks if it is accurate.
4. Layer 1 triage questions
   - Four broad yes/no questions.
5. Layer 2 drill-down questions
   - Conditional yes/no follow-ups based on Layer 1 answers.
   - Depending on the selected answers, this layer may show multiple follow-ups or none.
6. Results
   - ALAS shows all matching legal classifications, law basis, explanation, and recommended actions.
7. Restart
   - User can click Start Over for a new consultation.

Inference Method
Forward chaining.
The system gathers answers as boolean flags, evaluates all rules, and returns every rule whose conditions are fully satisfied.
Overlapping matches are allowed.

Project Files
- index.html : Chat shell and UI structure
- styles.css : Chat styling, bubbles, typing indicator, sticky composer
- src/main.js : App bootstrap and event wiring
- src/core/state.js : Initial state factory
- src/chat/flow.js : Conversation flow and state transitions
- src/engine/rules.js : Legal rules and triage questions
- src/engine/parser.js : Text normalization and incident signals
- src/engine/classifier.js : Category and subtype classification
- src/engine/extractor.js : Detail extraction and follow-up prompts
- src/ui/renderMessages.js : Message rendering
- src/ui/renderComposer.js : Composer rendering
- src/shared/helpers.js : Shared HTML/helpers
- src/shared/constants.js : Shared content and authority contacts
- README.txt : Documentation

How to Run
1. Open index.html in a browser.
2. Type the incident in the message box.
3. Confirm or edit your narrative.
4. Answer yes/no options provided by ALAS.
5. If applicable, answer drill-down follow-up questions.
6. Review the legal guidance returned by the system.

Quick Demo Scenarios
1. Hacking case
   - Unauthorized access = yes, data manipulated = yes
   - Expected: Hacking rule match
2. Estafa case
   - Money lost = yes, deception = yes, investment related = no
   - Expected: Estafa rule match
3. Revenge porn case
   - Intimate content shared = yes, without consent = yes
   - Expected: RA 9995 rule match
4. Harassment case
   - Harassed = yes, online platform = yes, repeated = yes
   - Expected: RA 11313 rule match
5. Investment scam case
   - Money lost = yes, deception = yes, investment related = yes
   - Expected: Investment scam rule match

Notes for Presentation
- Emphasize that this is a deterministic expert system, not an AI legal model.
- Explain why each result appears using satisfied rule conditions.
- Reiterate the legal disclaimer at the end of the demo.

GitHub Pages Deployment
1. Create or open the GitHub repository `rainbowmole/cybercrime_law_advisor_expert_system`.
2. Upload the project files to the repository root so `index.html` is at the top level.
3. In GitHub repo settings, open Pages and set Source to `GitHub Actions`.
4. Push to `main` and wait for the `Deploy to GitHub Pages` workflow to finish.
5. Open the published site from the repository Pages URL.
6. This project is static, so no backend or build step is required.

Live URL pattern
- Project site: `https://rainbowmole.github.io/cybercrime_law_advisor_expert_system/`
- If the repository name changes, the Pages URL changes with it.

System Scope & Limitations
- Static browser application with no backend or server dependencies
- Rule-based forward-chaining inference engine with deterministic matches
- Academic prototype for educational purposes only
- Philippine cybercrime focus based on the included legal categories
- No live API integration, web scraping, or dynamic legal database updates
