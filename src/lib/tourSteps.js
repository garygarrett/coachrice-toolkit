// The guided tours for the Session Observation Form page. `target` is a CSS selector for the item to highlight;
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
