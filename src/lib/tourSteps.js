// The guided tours. Every page a mentor coach can open has one, started from the "?" menu > Tour:
// Home (MENTOR_HOME_TOUR), All SOF/CRF forms (HOME_TOUR), one participant's forms (PERSON_TOUR), an open SOF
// (FORM_TOUR), an open CRF (REVIEW_TOUR), FAQ / Guide (GUIDE_TOUR) and Settings (SETTINGS_TOUR).
// The first tours below are for the Session Observation Form page. `target` is a CSS selector for the item to highlight;
// steps whose item is not on the screen (for example the cohort filter for someone with one cohort) are skipped.
// If you change the screen, update the matching step here and its data-tour marker in SessionObservation.jsx.

export const HOME_TOUR = [
  {
    title: 'Welcome to your forms page',
    body: 'This one-minute tour shows what each part of this page does. You can leave at any time. To replay it, select the round ? button at the bottom right, then Tour.',
  },
  {
    target: '[data-tour="sidebar-people"]',
    title: 'Your participants',
    body: 'Everyone assigned to you is listed here. The four dots under each name are SOF #1, #2, #3 and the Competency Review Form: green is Complete, orange is In progress, and an empty circle is Not started. Select a name to see just that person’s four forms.',
  },
  {
    target: '[data-tour="home-cohort"]',
    title: 'Pick a cohort',
    body: 'If you work with more than one cohort, choose one here. The lists below then show only that group.',
  },
  {
    target: '[data-tour="home-saved"]',
    title: 'Your Saved Forms',
    body: 'Your Session Observation Forms and Competency Review Forms (tagged CRF) are listed together here. The lists start closed: select In progress or Completed to open them. Select Open to keep working on a form. Delete removes the saved copy for good.',
  },
  {
    target: '[data-tour="home-byparticipant"]',
    title: 'See one participant at a time',
    body: 'Open By participant and choose a name to see their SOF #1, #2, and #3 and their Competency Review Form, with the status of each.',
  },
  {
    target: '[data-tour="home-who"]',
    title: 'Start or continue a form',
    body: 'Choose the participant you want to work on. Their four forms appear in a row with the status of each. Select Start to begin one, or Continue to keep working on a saved one. The trash can in a card’s top right corner deletes that saved form.',
  },
  {
    target: '[data-tour="home-transcript"]',
    title: 'Add the transcript',
    body: 'Choose a .txt or .pdf file, drop one here, or paste the text. You can also add a recording to listen along; it stays on your computer and is never uploaded. No transcript? Tick “I’ll input evidence manually” and type the evidence under each behavior instead.',
  },
  {
    target: '[data-tour="home-continue"]',
    title: 'Continue',
    body: 'Select Continue. With a transcript, you name the speakers and the tool highlights possible evidence for each ICF behavior. It only suggests: you edit the evidence and choose every rating. With manual evidence, the form opens straight away.',
  },
  {
    title: 'That is the forms page',
    body: 'When you select Start on an SOF, the transcript box appears under the cards. Open a form to see the form tour. FAQ / Guide has written steps and screenshots, and you can email CoachRICE@rice.edu with any question.',
  },
]

export const FORM_TOUR = [
  {
    title: 'Welcome to the observation form',
    body: 'The transcript is on the left, the ICF form is in the middle, and a narrow Jump bar is on the right. This short tour walks through each part.',
  },
  {
    target: '[data-tour="form-toolbar"]',
    title: 'Save and download',
    body: 'Back to my observations returns you to your forms; if something is not saved yet, it asks whether to save first. Save progress keeps your work, and the form also saves itself about 30 seconds after any change. Download form (.docx) fills in the original ICF Word form. The annotated transcript PDF shows your evidence highlighted.',
  },
  {
    target: '[data-tour="form-transcript"]',
    title: 'The transcript',
    body: 'The evidence for the behavior you have selected is highlighted here. If you added a recording, select a timestamp to hear that moment. If you started without a transcript, this panel says so, and you type the evidence yourself.',
  },
  {
    target: '[data-tour="form-add-turn"]',
    title: 'Add evidence',
    body: 'Select + to add a whole turn as evidence for the selected behavior. You can also select words in the transcript and press Add selected words above. Select the same button again to remove evidence. Under each behavior, + Type evidence lets you write evidence in your own words.',
  },
  {
    target: '[data-tour="form-report"]',
    title: 'Report evidence that looks wrong',
    body: 'Evidence the tool found has a thumbs-down button beside the × (remove) button. If it does not show the behavior, fits a different one, is from the wrong speaker, or does not match the transcript, select it, choose a reason, add a note if you like (please leave out names), and send. The button turns solid once it is reported. Reporting does not change your form, so also remove or edit the evidence yourself. Evidence you added by hand has no button.',
  },
  {
    target: '[data-tour="form-jump"]',
    title: 'Jump to a section',
    body: 'Use these buttons to move between Form details (Info), Competency 1, Competencies 3 to 8, and Signature (Sign). Hover over a button to see its full name. The small number, like 3/4, shows how many behaviors you have rated.',
  },
  {
    target: '#sec-c3',
    title: 'Rate each behavior',
    body: 'Every competency card lists its behaviors. Choose one rating for each, review its evidence, and add your own notes. At the bottom of each card, write the Areas of Strength and Areas for Development.',
  },
  {
    target: '#sec-sign',
    title: 'Sign and finish',
    body: 'Confirm the attestation, type your name, signature, and date. The Save card below lists anything still blank; select an item to jump straight to it. When every field is filled in, the form turns green and moves to Completed.',
  },
  {
    title: 'You are ready',
    body: 'To replay this tour, select the round ? button at the bottom right, then Tour. FAQ / Guide has written steps and screenshots, and you can email CoachRICE@rice.edu with any question.',
  },
]

// Tour of an open Competency Review Form (CompetencyReview.jsx + ReviewFields.jsx). Started from the "?" menu > Tour.
export const REVIEW_TOUR = [
  {
    title: 'Welcome to the Competency Review Form',
    body: 'This form sums up a participant’s three Session Observation Forms. Much of it is filled in for you from those forms, and you can change anything. This short tour walks through each part.',
  },
  {
    target: '[data-tour="crf-toolbar"]',
    title: 'Save and download',
    body: 'Back to my reviews returns you to your forms; if something is not saved yet, it asks whether to save first. Save progress keeps your work, and the form also saves itself about 30 seconds after any change. Refresh from Session Observation Forms re-applies the observations\u2019 ratings after you confirm. Download form (.docx) fills in the original ICF Word form.',
  },
  {
    target: '[data-tour="crf-sofs"]',
    title: 'See an observation beside the review',
    body: 'Select SOF #1, #2, or #3 to open that Session Observation Form in a panel on the right, read only. You can keep editing the review while it is open, and drag the panel’s left edge to make it wider.',
  },
  {
    target: '#crf-info',
    title: 'Form details',
    body: 'Your name and email, the client’s name, and the level fill in for you when they are empty. Check them, then add anything still missing, such as the client’s email and the review date.',
  },
  {
    target: '#crf-log',
    title: 'Session log',
    body: 'The dates of the participant’s saved observations fill in here, one row per form. Add the hours with the client above the log.',
  },
  {
    target: '#crf-c1',
    title: 'Competency 1: Ethical Practice',
    body: 'This is Yes when every observation marked both qualifiers Observed, and No if any was Not Observed. Add notes about confidentiality, boundaries, or conflicts of interest if needed.',
  },
  {
    target: '[data-tour="crf-chips"]',
    title: 'Ratings from the observations',
    body: 'These chips show how each observation rated this behavior, such as “#1 · Meets”. Select one to open that observation beside the review at this behavior.',
  },
  {
    target: '#crf-c3',
    title: 'Proficiency for each statement',
    body: 'A statement starts as Proficiency Demonstrated when any observation rated it Meets or Exceeds, and Not Yet when it was rated but never reached Meets. The Yes / No at the bottom of each competency follows the statements, and you can change any answer.',
  },
  {
    target: '#crf-strengths',
    title: 'Cumulative feedback',
    body: 'Write evidence-based feedback for two or three competencies, under Areas of strengths and Areas for development.',
  },
  {
    target: '#crf-sign',
    title: 'Signatures and attestations',
    body: 'Type your name and the date, and confirm the statements. You can also sign the downloaded Word form by hand.',
  },
  {
    target: '[data-tour="crf-missing"]',
    title: 'What is still open',
    body: 'This box lists anything still blank. When everything is filled in, it turns green and the review counts as Complete.',
  },
  {
    title: 'You are ready',
    body: 'To replay this tour, select the round ? button at the bottom right, then Tour. FAQ / Guide has written steps and screenshots, and you can email CoachRICE@rice.edu with any question.',
  },
]

// Mentor coach Home (MentorHome.jsx) and the parts of the page frame (sidebar, top bar, "?" button) every page shares.
export const MENTOR_HOME_TOUR = [
  {
    title: 'Welcome to the CoachRICE Toolkit',
    body: 'This short tour shows where everything is. You can leave at any time. To replay it, select the round ? button at the bottom right, then Tour. Every page has its own tour.',
  },
  {
    target: '[data-tour="sidebar-nav"]',
    title: 'Your pages',
    body: 'Home brings you back here. All SOF/CRF forms lists every Session Observation Form and Competency Review Form you have saved, and is where you start a form that is not tied to one person. Trends compares how your participants are doing with the whole cohort.',
  },
  {
    target: '[data-tour="sidebar-people"]',
    title: 'Your participants',
    body: 'Everyone assigned to you is listed here. The four dots under each name are SOF #1, #2, #3 and the Competency Review Form: green is Complete, orange is In progress, and an empty circle is Not started. Select a name to work on that person’s forms.',
  },
  {
    target: '[data-tour="mh-people"]',
    title: 'Your participants at a glance',
    body: 'The same people, with the status of each of their four forms spelled out. Select a card to open that participant. If you see no one, email CoachRICE@rice.edu to be assigned.',
  },
  {
    target: '[data-tour="mh-how"]',
    title: 'How it works',
    body: 'The order to work in: pick a participant, complete SOF #1, #2, and #3 from their session transcripts, then finish with the Competency Review Form, which fills itself in from the three observations.',
  },
  {
    target: '[data-tour="sidebar-help"]',
    title: 'FAQ / Guide',
    body: 'Written steps with screenshots for every part of the toolkit. You can also print it or save it as a PDF.',
  },
  {
    target: '[data-tour="topbar-user"]',
    title: 'Light or dark, and your settings',
    body: 'The moon or sun button switches between light and dark. Select your name to open Settings, where you can change your name, email, and password.',
  },
  {
    target: '[data-tour="help-button"]',
    title: 'Help is always here',
    body: 'This ? button is on every page. It opens Report a bug / give feedback, the FAQ, and the tour for the page you are on.',
  },
  {
    target: '[data-tour="sidebar-signout"]',
    title: 'Sign out',
    body: 'Sign out when you are done, especially on a shared computer. If a form has unsaved changes, you are asked first.',
  },
  {
    title: 'You are ready',
    body: 'Select a participant to begin. You can email CoachRICE@rice.edu with any question.',
  },
]

// One participant's four forms (/tools/session-observation?person=<id>, the "focusPerson" view in SessionObservation.jsx).
export const PERSON_TOUR = [
  {
    title: 'One participant’s forms',
    body: 'This page shows everything for one participant: their three Session Observation Forms and their Competency Review Form.',
  },
  {
    target: '[data-tour="person-header"]',
    title: 'Who you are working on',
    body: 'The participant’s name, and their cohort if you work with more than one. To switch to someone else, select another name in the sidebar.',
  },
  {
    target: '[data-tour="person-cards"]',
    title: 'Their four forms',
    body: 'Each card shows one form and its status: green Complete, orange In progress, or gray Not started. Select Start to begin a form, or Continue to keep working on a saved one. “Saved by another mentor coach” means someone else has that form, so there is no button. “Added by a CoachRICE admin” means an admin entered that SOF for you: select View to read it (you cannot change it).',
  },
  {
    target: '[data-tour="person-cards"]',
    title: 'Work in order',
    body: 'Start SOF #1, #2, and #3 as you observe each session. The Competency Review Form is last: it fills itself in from the observations you have saved, so start it once the three SOFs are done. The trash can in a card’s top right corner deletes that saved form for good.',
  },
  {
    target: '[data-tour="person-skills"]',
    title: 'Skills over time',
    body: 'Every qualifier and behavior across five forms: the two Observation Triads the participant did before mentor coaching, then SOF #1 to #3. Green means demonstrated (Observed, Meets, or Exceeds) and orange means not yet. “Change” shows whether a behavior improved from its first rating to its latest. The triads are for reference only: the Competency Review Form never uses them.',
  },
  {
    target: '[data-tour="person-triad-feedback"]',
    title: 'What the triad assessors wrote',
    body: 'The strengths, suggestions, and any ethical concerns from each Observation Triad, so you know what the participant was already working on.',
  },
  {
    target: '[data-tour="person-all"]',
    title: 'See all my forms',
    body: 'Go back to the full list of every form you have saved, for all your participants.',
  },
  {
    title: 'That is the participant page',
    body: 'Open a form and select ? > Tour again for a walk-through of that form. You can email CoachRICE@rice.edu with any question.',
  },
]

// FAQ / Guide reading view (FAQGuide.jsx). Not shown while an admin is editing.
export const GUIDE_TOUR = [
  {
    title: 'The FAQ / Guide',
    body: 'Written steps and screenshots for the toolkit. This short tour shows how to find your way around it.',
  },
  {
    target: '[data-tour="guide-toc"]',
    title: 'In this guide',
    body: 'Every section is listed here. Select one to jump to it. The list stays beside you as you scroll.',
  },
  {
    target: 'section[id^="guide-"]',
    title: 'The sections',
    body: 'Each section covers one task, with numbered steps and pictures of the screen.',
  },
  {
    target: '[data-tour="guide-tour-btn"]',
    title: 'Take a guided tour',
    body: 'Opens your forms page and starts its tour. Every page has its own tour under the ? button at the bottom right.',
  },
  {
    target: '[data-tour="guide-print"]',
    title: 'Print or save as PDF',
    body: 'Opens a clean copy of the guide and your browser’s print window. Choose Save as PDF to keep a copy. It is always the current version.',
  },
  {
    title: 'Still have a question?',
    body: 'Select ? > Report a bug / give feedback, or email CoachRICE@rice.edu.',
  },
]

// Settings (Settings.jsx).
export const SETTINGS_TOUR = [
  {
    title: 'Your settings',
    body: 'Change how your account looks and signs in. Each part saves on its own.',
  },
  {
    target: '[data-tour="settings-name"]',
    title: 'Your name',
    body: 'Your first and last name. It fills in Mentor Coach Name on new forms and shows in the top bar.',
  },
  {
    target: '[data-tour="settings-email"]',
    title: 'Email',
    body: 'The email you sign in with. It also fills in Mentor Coach Email on new forms. To change it, type your current password too.',
  },
  {
    target: '[data-tour="settings-password"]',
    title: 'Password',
    body: 'Type your current password, then the new one (at least 8 characters) twice. Forgot it? Sign out and use Forgot password on the sign-in page.',
  },
  {
    target: '[data-tour="settings-theme"]',
    title: 'Appearance',
    body: 'Choose Light or Dark. This browser remembers your choice. The moon or sun button in the top bar does the same thing.',
  },
]

// Trends page (Trends.jsx): mentor coaches' participants compared with the whole cohort.
export const TRENDS_TOUR = [
  {
    title: 'Trends',
    body: 'See how often your participants demonstrated each skill at every step, from the two Observation Triads before mentor coaching through SOF #3. For the triads you can also compare with the whole cohort (totals only, no one is named). For the SOFs you see only your own participants, so each SOF reflects your own judgment.',
  },
  {
    target: '[data-tour="trends-controls"]',
    title: 'Choose what to compare',
    body: 'Pick a cohort if you work with more than one, and choose which behaviors the chart shows: all 20, or one competency.',
  },
  {
    target: '[data-tour="trends-chart"]',
    title: 'The chart',
    body: 'The solid blue line is your participants; the dashed amber line is the whole cohort, shown for the two triads only. Point at a step to see the exact numbers. The table under the chart shows how many forms each group has at each step, so you can tell when a number rests on only a few forms.',
  },
  {
    target: '[data-tour="trends-table"]',
    title: 'Every behavior',
    body: 'Each cell shows your participants (top bar) and, for the triads, the cohort (bottom bar). The last column compares them at the latest triad both have ratings for. Orange means your group is 15 points or more below the cohort, a good place to focus your mentor coaching.',
  },
]
